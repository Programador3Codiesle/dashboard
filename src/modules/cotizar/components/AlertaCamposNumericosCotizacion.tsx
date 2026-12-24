"use client";

import { useEffect } from "react";

export function AlertaCamposNumericosCotizacion({
  mensaje,
  onClose,
}: {
  mensaje: string;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="alerta-campos-numericos-titulo"
    >
      <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-3 sm:p-4 md:p-6">
        <h3
          id="alerta-campos-numericos-titulo"
          className="text-lg font-semibold text-gray-900 mb-3"
        >
          Revise el documento o el teléfono
        </h3>
        <p className="text-sm text-gray-700 mb-6">{mensaje}</p>
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl text-sm font-medium brand-bg brand-bg-hover text-white"
          >
            Ok
          </button>
        </div>
      </div>
    </div>
  );
}
