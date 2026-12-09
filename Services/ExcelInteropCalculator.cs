using System.Collections.Concurrent;
using System.Runtime.InteropServices;
using EngenhariaDeCustos.Models;

namespace EngenhariaDeCustos.Services;

// Calcula as planilhas com o Microsoft Excel instalado na máquina (automação COM), pois as fórmulas
// do modelo (XLOOKUP, tabelas estruturadas, INDIRECT…) exigem o motor de cálculo do próprio Excel.
// O Excel é pesado para abrir, então uma única instância fica aberta com o modelo carregado e atende
// um cálculo por vez em uma thread STA dedicada; ela é fechada após um período sem uso.
public sealed class ExcelInteropCalculator(ILogger<ExcelInteropCalculator> logger) : ISpreadsheetCalculator, IDisposable
{
    private static readonly TimeSpan IdleTimeout = TimeSpan.FromMinutes(10);
    private static readonly TimeSpan BusyRetryDelay = TimeSpan.FromMilliseconds(500);
    private const int MaxBusyAttempts = 120;
    private const int RpcCallRejected = unchecked((int)0x80010001);
    private const int RpcRetryLater = unchecked((int)0x8001010A);

    private readonly BlockingCollection<Action> _queue = new();
    private readonly object _startLock = new();
    private Thread? _thread;

    private dynamic? _excel;
    private dynamic? _workbook;
    private string? _openTemplatePath;

    public Task<SpreadsheetResult> FillAndSaveAsync(
        KitSpreadsheetDefinition kit,
        string templatePath,
        IReadOnlyDictionary<string, object> values,
        string destinationPath)
    {
        var completion = new TaskCompletionSource<SpreadsheetResult>(TaskCreationOptions.RunContinuationsAsynchronously);

        EnsureThreadStarted();
        _queue.Add(() =>
        {
            try
            {
                completion.SetResult(FillAndSave(kit, templatePath, values, destinationPath));
            }
            catch (Exception exception)
            {
                // Erros de entrada não afetam o Excel; qualquer outro pode ter deixado o Excel em
                // estado inconsistente, então ele é reiniciado no próximo cálculo.
                if (exception is not SpreadsheetException)
                {
                    CloseExcel();
                }

                completion.SetException(exception);
            }
        });

        return completion.Task;
    }

    private void EnsureThreadStarted()
    {
        lock (_startLock)
        {
            if (_thread is not null)
            {
                return;
            }

            _thread = new Thread(RunQueue) { IsBackground = true, Name = "Excel" };
            if (OperatingSystem.IsWindows())
            {
                _thread.SetApartmentState(ApartmentState.STA);
            }

            _thread.Start();
        }
    }

    private void RunQueue()
    {
        while (!_queue.IsCompleted)
        {
            if (_queue.TryTake(out var work, IdleTimeout))
            {
                work();
            }
            else
            {
                CloseExcel();
            }
        }

        CloseExcel();
    }

    private SpreadsheetResult FillAndSave(
        KitSpreadsheetDefinition kit,
        string templatePath,
        IReadOnlyDictionary<string, object> values,
        string destinationPath)
    {
        RetryWhileBusy(() =>
        {
            OpenTemplate(templatePath);
            return 0;
        });

        // Preencher, calcular, ler e salvar podem ser repetidos sem efeito colateral.
        return RetryWhileBusy(() =>
        {
            dynamic sheet = _workbook!.Worksheets.Item(kit.SheetName);
            foreach (var (address, value) in values)
            {
                sheet.Range(address).Value2 = value;
            }

            _excel!.CalculateFull();

            // Erros do Excel (#DIV/0!, #N/A…) chegam como inteiros em vez de double.
            double ReadNumber(string address)
            {
                object? value = sheet.Range(address).Value2;

                return value is double number
                    ? number
                    : throw new SpreadsheetException(
                        $"A planilha não conseguiu calcular o resultado ({address}). Confira os valores informados (ex.: a extensão da rede deve ser maior que zero).");
            }

            var result = new SpreadsheetResult(
                ReadNumber(kit.ResultCells.TotalWithoutBdi),
                ReadNumber(kit.ResultCells.Bdi),
                ReadNumber(kit.ResultCells.TotalWithBdi),
                ReadNumber(kit.ResultCells.TotalWithBdiPerMeter));

            Directory.CreateDirectory(Path.GetDirectoryName(destinationPath)!);
            _workbook.SaveCopyAs(destinationPath);

            return result;
        });
    }

    // O Excel recusa chamadas COM enquanto está ocupado (abrindo ou calculando o modelo grande);
    // nesse caso basta tentar de novo.
    private static T RetryWhileBusy<T>(Func<T> action)
    {
        for (var attempt = 1; ; attempt++)
        {
            try
            {
                return action();
            }
            catch (COMException exception) when (attempt < MaxBusyAttempts && exception.HResult is RpcCallRejected or RpcRetryLater)
            {
                Thread.Sleep(BusyRetryDelay);
            }
        }
    }

    private void OpenTemplate(string templatePath)
    {
        if (_workbook is not null && string.Equals(_openTemplatePath, templatePath, StringComparison.OrdinalIgnoreCase))
        {
            return;
        }

        CloseWorkbook();

        if (_excel is null)
        {
            var excelType = OperatingSystem.IsWindows() ? Type.GetTypeFromProgID("Excel.Application") : null;
            if (excelType is null)
            {
                throw new SpreadsheetException("O Microsoft Excel não está instalado neste servidor; não é possível calcular a planilha.");
            }

            _excel = Activator.CreateInstance(excelType)!;
            _excel.Visible = false;
            _excel.DisplayAlerts = false;
            _excel.EnableEvents = false;
            _excel.ScreenUpdating = false;
            _excel.AskToUpdateLinks = false;
            // 3 = msoAutomationSecurityForceDisable: o modelo é .xlsm, mas as macros nunca devem rodar.
            _excel.AutomationSecurity = 3;
        }

        // UpdateLinks = 0 (não atualiza vínculos externos) e ReadOnly = true: o modelo nunca é alterado.
        _workbook = _excel.Workbooks.Open(templatePath, 0, true);
        _openTemplatePath = templatePath;
        logger.LogInformation("Modelo de planilha aberto no Excel: {Template}", templatePath);
    }

    private void CloseWorkbook()
    {
        if (_workbook is not null)
        {
            try { _workbook.Close(false); } catch (COMException) { }
            ReleaseCom(_workbook);
        }

        _workbook = null;
        _openTemplatePath = null;
    }

    private void CloseExcel()
    {
        CloseWorkbook();

        if (_excel is not null)
        {
            try { _excel.Quit(); } catch (COMException) { }
            ReleaseCom(_excel);
        }

        _excel = null;
    }

    private static void ReleaseCom(object comObject)
    {
        if (OperatingSystem.IsWindows() && Marshal.IsComObject(comObject))
        {
            Marshal.FinalReleaseComObject(comObject);
        }
    }

    public void Dispose()
    {
        _queue.CompleteAdding();
        _thread?.Join(TimeSpan.FromSeconds(30));
        _queue.Dispose();
    }
}
