namespace EngenhariaDeCustos.Models;

// Catálogo das planilhas dos kits. Os ids das células de entrada são os mesmos ids dos campos
// do formulário (ClientApp/src/components/kits/definitions); as células de fórmula não entram.
public static class KitSpreadsheets
{
    private static readonly Dictionary<string, KitSpreadsheetDefinition> Definitions = new(StringComparer.Ordinal)
    {
        ["adutora-e-rede-de-agua"] = new KitSpreadsheetDefinition(
            KitId: "adutora-e-rede-de-agua",
            TemplateFileName: "VCA_ADUTORA_E_REDE_DE_AGUA_Rev01.xlsm",
            SheetName: "Kit",
            InputCells: BuildAdutoraRedeAguaInputs(),
            ResultCells: new SpreadsheetResultCells("H173", "H174", "H175", "H176")),
    };

    public static bool TryGet(string kitId, out KitSpreadsheetDefinition definition) =>
        Definitions.TryGetValue(kitId, out definition!);

    private static Dictionary<string, SpreadsheetCellType> BuildAdutoraRedeAguaInputs()
    {
        var cells = new Dictionary<string, SpreadsheetCellType>(StringComparer.Ordinal);

        void Add(SpreadsheetCellType type, params string[] addresses)
        {
            foreach (var address in addresses)
            {
                cells[address] = type;
            }
        }

        Add(SpreadsheetCellType.Text,
            "F5", "F6", "F7", "F11", "F12", "F13", "F15", "F21", "F23", "F24", "F27",
            "F67", "F68", "F69", "F78", "F79", "F84", "F85", "F90", "F91", "F92", "F94", "F95", "F96");

        Add(SpreadsheetCellType.Number,
            "F8", "F14", "F16", "F17", "F26", "F28", "F31", "F32", "F35", "F36", "F39", "F42", "F44", "F47",
            "F49", "F51", "F53", "F55", "F57", "F59", "F71", "F72", "F73", "F74", "F75", "F76",
            "F80", "F81", "F82", "F83", "F86", "F87", "F88", "F89", "F93", "F97");

        Add(SpreadsheetCellType.Percent, "F25", "F34", "F66");

        return cells;
    }
}
