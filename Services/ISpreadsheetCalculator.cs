using EngenhariaDeCustos.Models;

namespace EngenhariaDeCustos.Services;

public sealed record SpreadsheetResult(double TotalWithoutBdi, double Bdi, double TotalWithBdi, double TotalWithBdiPerMeter);

public interface ISpreadsheetCalculator
{
    // Escreve os valores nas células de entrada do modelo, deixa a planilha recalcular, lê os
    // resultados e grava uma cópia preenchida em `destinationPath`. Os valores são `double` ou `string`.
    Task<SpreadsheetResult> FillAndSaveAsync(
        KitSpreadsheetDefinition kit,
        string templatePath,
        IReadOnlyDictionary<string, object> values,
        string destinationPath);
}
