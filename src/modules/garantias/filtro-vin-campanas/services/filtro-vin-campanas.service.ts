import { getApiBaseUrl } from '@/config/public-env';
import { fetchWithAuth } from '@/utils/api';

export type FiltroVinResultado = {
  filasEntrada: number;
  filasSalida: number;
  nombre: string;
};

async function mensajeError(response: Response, fallback: string): Promise<string> {
  try {
    const json = (await response.json()) as { message?: string | string[] };
    const message = Array.isArray(json.message) ? json.message[0] : json.message;
    return message || fallback;
  } catch {
    return fallback;
  }
}

function nombreDescarga(disposition: string | null): string {
  const match = disposition?.match(/filename="([^"]+)"/);
  return match?.[1] || 'filtro-vin-campanas.xlsx';
}

function numeroEncabezado(response: Response, nombre: string): number {
  const valor = Number(response.headers.get(nombre));
  return Number.isFinite(valor) ? valor : 0;
}

export const filtroVinCampanasService = {
  async filtrar(archivo: File): Promise<FiltroVinResultado> {
    const form = new FormData();
    form.append('excel', archivo);
    const response = await fetchWithAuth(
      `${getApiBaseUrl()}/garantias/filtro-vin-campanas`,
      { method: 'POST', body: form },
    );
    if (!response.ok) {
      throw new Error(await mensajeError(response, 'No se pudo filtrar el archivo.'));
    }

    const nombre = nombreDescarga(response.headers.get('Content-Disposition'));
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = nombre;
    enlace.click();
    URL.revokeObjectURL(url);

    return {
      filasEntrada: numeroEncabezado(response, 'X-Filas-Entrada'),
      filasSalida: numeroEncabezado(response, 'X-Filas-Salida'),
      nombre,
    };
  },
};
