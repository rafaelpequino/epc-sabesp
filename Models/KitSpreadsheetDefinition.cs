namespace EngenhariaDeCustos.Models;

public enum SpreadsheetCellType
{
    Text,
    Number,
    // O usuário digita 100 (%) e a planilha guarda 1 (formato de porcentagem).
    Percent,
}

public sealed record SpreadsheetResultCells(string TotalWithoutBdi, string Bdi, string TotalWithBdi, string TotalWithBdiPerMeter);

// Descreve como um kit se liga à sua planilha: arquivo-modelo, aba, células de entrada e de resultado.
public sealed record KitSpreadsheetDefinition(
    string KitId,
    string TemplateFileName,
    string SheetName,
    IReadOnlyDictionary<string, SpreadsheetCellType> InputCells,
    SpreadsheetResultCells ResultCells);
