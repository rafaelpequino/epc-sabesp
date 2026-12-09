namespace EngenhariaDeCustos.Services;

// Falha esperada ao preencher ou calcular a planilha, com mensagem própria para exibir ao usuário.
public sealed class SpreadsheetException(string message, Exception? innerException = null)
    : Exception(message, innerException);
