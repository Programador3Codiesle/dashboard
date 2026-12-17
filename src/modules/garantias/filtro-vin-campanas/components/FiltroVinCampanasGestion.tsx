'use client';

import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { GarantiasPageFrame } from '@/modules/garantias/components/GarantiasPageFrame';
import { GARANTIAS_COPY } from '@/modules/garantias/constants';
import { filtroVinCampanasService } from '@/modules/garantias/filtro-vin-campanas/services/filtro-vin-campanas.service';
import { useGarantiasPageGuard } from '@/modules/garantias/shared/hooks/useGarantiasPageGuard';
import { FILTRO_VIN_CAMPANAS_SUBMENU_ID } from '@/utils/constants';

const COPY = GARANTIAS_COPY.filtroVin;

function esXlsx(archivo: File): boolean {
  return archivo.name.trim().toLowerCase().endsWith('.xlsx');
}

function peso(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function FiltroVinCampanasGestion() {
  const { blocked } = useGarantiasPageGuard(FILTRO_VIN_CAMPANAS_SUBMENU_ID);
  const [archivo, setArchivo] = useState<File | null>(null);
  const [arrastrando, setArrastrando] = useState(false);
  const [avisoLocal, setAvisoLocal] = useState<string | null>(null);
  const [conteo, setConteo] = useState<{ entrada: number; salida: number } | null>(
    null,
  );

  const filtrar = useMutation({
    mutationFn: (file: File) => filtroVinCampanasService.filtrar(file),
    onSuccess: (resultado) => {
      setConteo({
        entrada: resultado.filasEntrada,
        salida: resultado.filasSalida,
      });
    },
  });

  if (blocked) return null;

  function elegir(file: File | null) {
    setConteo(null);
    filtrar.reset();
    if (!file) {
      setArchivo(null);
      setAvisoLocal(null);
      return;
    }
    if (!esXlsx(file)) {
      setArchivo(null);
      setAvisoLocal('El archivo debe ser xlsx.');
      return;
    }
    setAvisoLocal(null);
    setArchivo(file);
  }

  const errorTexto = avisoLocal
    ? avisoLocal
    : filtrar.isError
      ? filtrar.error instanceof Error && filtrar.error.message
        ? filtrar.error.message
        : COPY.error
      : null;

  return (
    <GarantiasPageFrame
      title={COPY.title}
      backHref="/dashboard/garantias"
      backLabel="← Volver a Garantías"
    >
      <section className="app-section-card w-full min-w-0 max-w-3xl space-y-5">
          <p className="max-w-2xl text-sm leading-6 text-gray-600">{COPY.intro}</p>

          <label
            htmlFor="filtro-vin-archivo"
            onDragOver={(event) => {
              event.preventDefault();
              setArrastrando(true);
            }}
            onDragLeave={() => setArrastrando(false)}
            onDrop={(event) => {
              event.preventDefault();
              setArrastrando(false);
              elegir(event.dataTransfer.files?.[0] ?? null);
            }}
            className={`flex min-h-40 cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed px-6 py-8 text-center transition-colors focus-within:shadow-[0_0_0_2px_var(--color-primary-ring)] ${
              arrastrando
                ? 'border-[var(--color-primary)] brand-bg-light'
                : 'brand-border-active bg-white hover:bg-[var(--color-primary-light)]'
            }`}
          >
            <input
              id="filtro-vin-archivo"
              type="file"
              accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              className="sr-only"
              onChange={(event) => {
                elegir(event.target.files?.[0] ?? null);
                event.target.value = '';
              }}
            />
            <span className="text-sm font-semibold text-gray-800">{COPY.soltar}</span>
            <span className="mt-1 text-xs text-gray-500">{COPY.formato}</span>
            {archivo ? (
              <span className="mt-4 max-w-full truncate rounded-full brand-badge px-3 py-1 text-xs font-medium">
                {archivo.name} · {peso(archivo.size)}
              </span>
            ) : null}
          </label>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="min-w-0 text-xs leading-5 text-gray-500">{COPY.temporal}</p>
            <button
              type="button"
              disabled={!archivo || filtrar.isPending}
              aria-busy={filtrar.isPending}
              onClick={() => {
                if (!archivo) return;
                filtrar.mutate(archivo);
              }}
              className={`inline-flex shrink-0 items-center justify-center rounded-xl px-5 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed ${
                archivo
                  ? 'brand-btn disabled:opacity-60'
                  : 'cursor-not-allowed bg-gray-100 text-gray-400'
              }`}
            >
              {filtrar.isPending ? COPY.filtrando : COPY.boton}
            </button>
          </div>

          {errorTexto ? (
            <p role="alert" className="text-sm text-[var(--color-danger)]">
              {errorTexto}
            </p>
          ) : null}

          {conteo ? (
            <div
              role="status"
              aria-live="polite"
              className="flex min-w-0 flex-col gap-3 rounded-2xl border border-[color-mix(in_srgb,var(--color-success)_28%,white)] bg-[var(--color-success-soft)] px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5"
            >
              <div className="flex min-w-0 items-center gap-5">
                <div className="min-w-0">
                  <p className="text-xs text-gray-500">Entraron</p>
                  <p className="text-xl font-semibold tabular-nums text-gray-900">
                    {conteo.entrada.toLocaleString('es-CO')}
                  </p>
                </div>
                <span
                  aria-hidden="true"
                  className="h-8 w-px shrink-0 bg-[color-mix(in_srgb,var(--color-success)_35%,white)]"
                />
                <div className="min-w-0">
                  <p className="text-xs text-gray-500">Salieron</p>
                  <p className="text-xl font-semibold tabular-nums text-[var(--color-success)]">
                    {conteo.salida.toLocaleString('es-CO')}
                  </p>
                </div>
              </div>
              <p className="text-sm font-medium text-gray-700">Archivo descargado</p>
            </div>
          ) : null}
      </section>
    </GarantiasPageFrame>
  );
}
