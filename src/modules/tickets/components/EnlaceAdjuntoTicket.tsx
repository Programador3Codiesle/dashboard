"use client";

import { useState } from "react";
import { FileText } from "lucide-react";
import { useToast } from "@/components/shared/ui/ToastContext";
import { fetchWithAuth } from "@/utils/api";
import { ticketAdjuntoKind } from "@/modules/tickets/utils/ticket-detalle";

export function EnlaceAdjuntoTicket({
  href,
  nombre,
  className,
}: {
  href: string;
  nombre: string;
  className: string;
}) {
  const excel = ticketAdjuntoKind(nombre) === "excel";
  const { showError } = useToast();
  const [descargando, setDescargando] = useState(false);
  const etiqueta = nombre.split("/").pop() || nombre;

  const descargar = async () => {
    if (descargando) return;
    setDescargando(true);
    try {
      const resp = await fetchWithAuth(href);
      if (!resp.ok) throw new Error("No se pudo descargar el Excel");
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const enlace = document.createElement("a");
      enlace.href = url;
      enlace.download = etiqueta;
      document.body.appendChild(enlace);
      enlace.click();
      enlace.remove();
      URL.revokeObjectURL(url);
    } catch {
      showError("No se pudo descargar el Excel.");
    } finally {
      setDescargando(false);
    }
  };

  const contenido = (
    <>
      <FileText size={14} />
      <span className="truncate max-w-[min(280px,calc(100vw-8rem))]">
        {descargando ? "Descargando…" : etiqueta}
      </span>
    </>
  );

  if (excel) {
    return (
      <button
        type="button"
        onClick={() => void descargar()}
        className={className}
      >
        {contenido}
      </button>
    );
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
    >
      {contenido}
    </a>
  );
}
