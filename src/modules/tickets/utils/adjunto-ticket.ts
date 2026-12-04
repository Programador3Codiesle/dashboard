export const TICKET_ADJUNTO_MAX_BYTES = 5 * 1024 * 1024;

export const MSG_ADJUNTO_TICKET_PESADO =
  "El archivo es muy pesado. Supera el límite de 5 MB. Envíalo por correo a sistemas@codiesel.co";

const EXTENSIONES_TICKET = new Set([
  "png",
  "jpg",
  "jpeg",
  "pdf",
  "xls",
  "xlsx",
]);

function extensionAdjunto(nombre: string): string {
  const base = nombre.split(/[/\\]/).pop() ?? "";
  const punto = base.lastIndexOf(".");
  if (punto <= 0) return "";
  return base.slice(punto + 1).toLowerCase();
}

/** null si el archivo se puede adjuntar. Si no, el texto de la alerta. */
export function alertaAdjuntoTicket(file: File): string | null {
  const ext = extensionAdjunto(file.name);
  if (!EXTENSIONES_TICKET.has(ext)) {
    return "Tipo de archivo no permitido. Solo se permiten PNG, JPG, PDF y Excel.";
  }
  if (file.size <= TICKET_ADJUNTO_MAX_BYTES) return null;
  return MSG_ADJUNTO_TICKET_PESADO;
}
