namespace EngenhariaDeCustos.Models.Dtos;

// Valores do formulário indexados pelo endereço da célula (ex.: "F14"), como digitados pelo usuário.
public sealed record CalculateTrechoRequest(Dictionary<string, string>? Values);

public sealed record TrechoResultDto(
    double TotalWithoutBdi,
    double BdiPercent,
    double TotalWithBdi,
    double TotalWithBdiPerMeter);

public sealed record TrechoFileReference(Guid Id, string? Name);

public sealed record DownloadTrechosRequest(List<TrechoFileReference>? Trechos);
