using EngenhariaDeCustos.Models.Dtos;
using EngenhariaDeCustos.Services;
using Microsoft.AspNetCore.Mvc;

namespace EngenhariaDeCustos.Controllers;

[ApiController]
[Route("api/kits/{kitId}/trechos")]
public sealed class KitTrechosController(KitTrechoService service) : ControllerBase
{
    // Cria (ou substitui) a planilha preenchida do trecho e devolve os totais calculados por ela.
    [HttpPut("{trechoId:guid}")]
    public async Task<ActionResult<TrechoResultDto>> Save(string kitId, Guid trechoId, CalculateTrechoRequest request)
    {
        if (!KitTrechoService.KitExists(kitId))
        {
            return NotFound();
        }

        try
        {
            return await service.SaveAsync(kitId, trechoId, request.Values ?? []);
        }
        catch (ArgumentException exception)
        {
            return Problem(exception.Message, statusCode: StatusCodes.Status400BadRequest);
        }
        catch (SpreadsheetException exception)
        {
            return Problem(exception.Message, statusCode: StatusCodes.Status500InternalServerError);
        }
    }

    [HttpDelete("{trechoId:guid}")]
    public IActionResult Delete(string kitId, Guid trechoId)
    {
        if (!KitTrechoService.KitExists(kitId))
        {
            return NotFound();
        }

        service.Delete(kitId, trechoId);
        return NoContent();
    }

    // ZIP com a planilha de cada trecho informado.
    [HttpPost("download")]
    public IActionResult Download(string kitId, DownloadTrechosRequest request)
    {
        if (!KitTrechoService.KitExists(kitId))
        {
            return NotFound();
        }

        if (request.Trechos is not { Count: > 0 })
        {
            return Problem("Informe ao menos um trecho.", statusCode: StatusCodes.Status400BadRequest);
        }

        var zip = service.CreateZip(kitId, request.Trechos);
        return zip is null
            ? Problem("A planilha de algum trecho não foi encontrada. Salve o trecho novamente.", statusCode: StatusCodes.Status404NotFound)
            : File(zip, "application/zip", $"{kitId}.zip");
    }
}
