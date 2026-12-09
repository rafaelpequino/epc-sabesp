using System.Globalization;
using System.IO.Compression;
using EngenhariaDeCustos.Models;
using EngenhariaDeCustos.Models.Dtos;

namespace EngenhariaDeCustos.Services;

// Gera e guarda uma planilha preenchida por trecho de cada kit. O id do trecho (GUID criado pelo
// frontend) é o nome do arquivo, então salvar de novo o mesmo trecho substitui a planilha anterior.
public sealed class KitTrechoService(
    ISpreadsheetCalculator calculator,
    IWebHostEnvironment environment,
    IConfiguration configuration)
{
    private const string FileExtension = ".xlsm";

    private string TemplatesDirectory => Path.Combine(environment.ContentRootPath, "Templates");

    private string StorageDirectory => Path.GetFullPath(
        configuration["KitSpreadsheets:StoragePath"] ?? "App_Data/trechos",
        environment.ContentRootPath);

    public static bool KitExists(string kitId) => KitSpreadsheets.TryGet(kitId, out _);

    public async Task<TrechoResultDto> SaveAsync(string kitId, Guid trechoId, IReadOnlyDictionary<string, string> inputs)
    {
        var kit = GetKit(kitId);
        var values = ParseValues(kit, inputs);

        var result = await calculator.FillAndSaveAsync(
            kit,
            Path.Combine(TemplatesDirectory, kit.TemplateFileName),
            values,
            GetFilePath(kitId, trechoId));

        return new TrechoResultDto(
            TotalWithoutBdi: result.TotalWithoutBdi,
            BdiPercent: Math.Round(result.Bdi * 100, 4),
            TotalWithBdi: result.TotalWithBdi,
            TotalWithBdiPerMeter: result.TotalWithBdiPerMeter);
    }

    public void Delete(string kitId, Guid trechoId)
    {
        GetKit(kitId);
        File.Delete(GetFilePath(kitId, trechoId));
    }

    // Monta o ZIP em arquivo temporário (removido ao fechar o stream) porque cada planilha tem ~12 MB.
    // Devolve null se algum trecho não tiver planilha gerada.
    public Stream? CreateZip(string kitId, IReadOnlyList<TrechoFileReference> trechos)
    {
        GetKit(kitId);

        var files = trechos.Select(trecho => GetFilePath(kitId, trecho.Id)).ToList();
        if (files.Any(file => !File.Exists(file)))
        {
            return null;
        }

        var zipStream = new FileStream(
            Path.GetTempFileName(),
            FileMode.Create,
            FileAccess.ReadWrite,
            FileShare.None,
            bufferSize: 81920,
            FileOptions.DeleteOnClose);

        try
        {
            var usedNames = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            using (var archive = new ZipArchive(zipStream, ZipArchiveMode.Create, leaveOpen: true))
            {
                for (var index = 0; index < trechos.Count; index++)
                {
                    var entryName = UniqueEntryName(trechos[index].Name, index + 1, usedNames);
                    // As planilhas já são ZIPs compactados: comprimir de novo só gastaria tempo.
                    archive.CreateEntryFromFile(files[index], entryName, CompressionLevel.NoCompression);
                }
            }

            zipStream.Position = 0;
            return zipStream;
        }
        catch
        {
            zipStream.Dispose();
            throw;
        }
    }

    private static KitSpreadsheetDefinition GetKit(string kitId) =>
        KitSpreadsheets.TryGet(kitId, out var kit)
            ? kit
            : throw new ArgumentException($"Kit desconhecido: {kitId}.", nameof(kitId));

    private string GetFilePath(string kitId, Guid trechoId) =>
        Path.Combine(StorageDirectory, kitId, trechoId.ToString("N") + FileExtension);

    private static string UniqueEntryName(string? name, int position, HashSet<string> usedNames)
    {
        var cleanName = string.Concat((name ?? string.Empty).Trim().Select(c => Path.GetInvalidFileNameChars().Contains(c) ? '_' : c));
        var baseName = $"Trecho {(cleanName.Length > 0 ? cleanName : position.ToString(CultureInfo.InvariantCulture))}";

        var candidate = baseName + FileExtension;
        for (var copy = 2; !usedNames.Add(candidate); copy++)
        {
            candidate = $"{baseName} ({copy}){FileExtension}";
        }

        return candidate;
    }

    // Converte o texto de cada campo no tipo da célula. Todas as células de entrada são obrigatórias:
    // uma ausência deixaria silenciosamente o valor antigo do modelo na planilha.
    private static Dictionary<string, object> ParseValues(KitSpreadsheetDefinition kit, IReadOnlyDictionary<string, string> inputs)
    {
        var unknown = inputs.Keys.Where(address => !kit.InputCells.ContainsKey(address)).ToList();
        if (unknown.Count > 0)
        {
            throw new ArgumentException($"Campos desconhecidos: {string.Join(", ", unknown)}.");
        }

        var missing = kit.InputCells.Keys.Where(address => !inputs.ContainsKey(address)).ToList();
        if (missing.Count > 0)
        {
            throw new ArgumentException($"Campos obrigatórios ausentes: {string.Join(", ", missing)}.");
        }

        var values = new Dictionary<string, object>(kit.InputCells.Count, StringComparer.Ordinal);
        foreach (var (address, type) in kit.InputCells)
        {
            var text = inputs[address].Trim();

            if (type == SpreadsheetCellType.Text)
            {
                if (text.Length == 0)
                {
                    throw new ArgumentException($"O campo {address} é obrigatório.");
                }

                values[address] = text;
                continue;
            }

            // Os campos numéricos usam vírgula decimal; vazio equivale a zero.
            var number = 0d;
            if (text.Length > 0 &&
                !double.TryParse(text.Replace(',', '.'), NumberStyles.Float, CultureInfo.InvariantCulture, out number))
            {
                throw new ArgumentException($"O valor do campo {address} não é um número válido.");
            }

            values[address] = type == SpreadsheetCellType.Percent ? number / 100 : number;
        }

        return values;
    }
}
