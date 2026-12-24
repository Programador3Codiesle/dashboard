const SOLO_DIGITOS = /^\d+$/;

function describirCaracteresInvalidos(valor: string): string {
  const hallazgos: string[] = [];
  if (valor.includes("-")) hallazgos.push("guiones");
  if (/\s/.test(valor)) hallazgos.push("espacios");
  if (valor.includes(".")) hallazgos.push("puntos");
  if (/[^\d\s.-]/.test(valor)) hallazgos.push("otros caracteres");
  return hallazgos.join(", ");
}

export function mensajeCampoBigIntInvalido(
  valor: string | number | null | undefined,
  etiqueta: string,
): string | null {
  if (valor == null || String(valor).trim() === "") {
    return `${etiqueta} es obligatorio y debe tener solo números. Si el DMS lo trae vacío o con guiones, espacios o puntos, corríjalo y actualice el dato en el DMS.`;
  }

  const texto = String(valor).trim();
  if (!SOLO_DIGITOS.test(texto)) {
    const detalle = describirCaracteresInvalidos(texto);
    return `${etiqueta} tiene ${detalle} (${texto}). Borre esos caracteres y deje solo números para cotizar. Después actualice el dato en el DMS para que llegue sin guiones, espacios ni puntos.`;
  }

  return null;
}

export function mensajeCamposCotizacionInvalidos(params: {
  nitCliente: string | number | null | undefined;
  telfCliente: string | number | null | undefined;
}): string | null {
  return (
    mensajeCampoBigIntInvalido(params.nitCliente, "El documento del cliente") ??
    mensajeCampoBigIntInvalido(params.telfCliente, "El teléfono del cliente")
  );
}

export function mensajeCamposCotizacionConFormatoInvalido(params: {
  nitCliente: string | number | null | undefined;
  telfCliente: string | number | null | undefined;
}): string | null {
  const nit = params.nitCliente == null ? "" : String(params.nitCliente).trim();
  const telefono =
    params.telfCliente == null ? "" : String(params.telfCliente).trim();

  if (nit) {
    const mensajeNit = mensajeCampoBigIntInvalido(
      nit,
      "El documento del cliente",
    );
    if (mensajeNit) return mensajeNit;
  }

  if (telefono) {
    return mensajeCampoBigIntInvalido(telefono, "El teléfono del cliente");
  }

  return null;
}
