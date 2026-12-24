'use client';

import { COTIZAR_LIVIANOS_SUBMENU_ID } from '@/utils/constants';
import { useCotizarPageGuard } from '@/modules/cotizar/shared/hooks/useCotizarPageGuard';
import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Save, Search } from "lucide-react";
import {
  useCotizadorLivianosInit,
  useModelosLivianos,
  useRevisionesLivianos,
  useRevisionDetalleLivianos,
  useVehiculoPorPlaca,
} from "@/modules/cotizador/hooks/useCotizadorLivianos";
import { useMutation } from "@tanstack/react-query";
import {
  cotizadorLivianosService,
  type AdicionalesModalResponse,
  type ManoObraAdicionalModal,
  type ManoObraCotizacionRow,
  type RepuestoCotizacionRow,
} from "@/modules/cotizador/services/cotizador-livianos.service";
import { useToast } from "@/components/shared/ui/ToastContext";
import { getApiBaseUrl } from "@/config/public-env";
import { useAuth } from "@/core/auth/hooks/useAuth";
import { getErrorMessage } from "@/modules/cotizar/utils/get-error-message";
import { PageTitleRow } from '@/components/shared/layout/PageTitleRow';
import {
  esCategoriaMandatorio,
  esManoObraMantenimientoBloqueada,
  mensajeAlertaMandatorio,
  MSG_MO_MANTENIMIENTO,
  type AlertaChecklistLivianos,
} from "@/modules/cotizar/utils/cotizar-livianos-checklist";
import {
  mensajeCampoBigIntInvalido,
  mensajeCamposCotizacionConFormatoInvalido,
  mensajeCamposCotizacionInvalidos,
} from "@/modules/cotizar/utils/campos-numericos-cotizacion";
import { AlertaCamposNumericosCotizacion } from "@/modules/cotizar/components/AlertaCamposNumericosCotizacion";

const MENSAJE_PLACA_NO_REGISTRADA =
  "No se encontró información para la placa ingresada.";

function abrirPdfCotizacionLivianos(params: {
  idCotizacion: number;
  placa: string;
  empresa?: number | null;
}) {
  const baseUrl = getApiBaseUrl();
  let url = `${baseUrl}/cotizador/informe-cotizaciones/pdf?origen=livianos&idCotizacion=${params.idCotizacion}&placa=${encodeURIComponent(
    params.placa,
  )}`;
  if (params.empresa != null) url += `&empresa=${params.empresa}`;
  window.open(url, "_blank", "noopener,noreferrer");
}

export function CotizarLivianosGestion() {
  const { blocked } = useCotizarPageGuard(COTIZAR_LIVIANOS_SUBMENU_ID);
  const [placaBusqueda, setPlacaBusqueda] = useState("");
  const [placaConsultada, setPlacaConsultada] = useState<string | null>(null);
  const [bodegaSeleccionada, setBodegaSeleccionada] = useState<number | null>(null);
  const [revisionSeleccionada, setRevisionSeleccionada] = useState<number | null>(null);
  const [kilometrajeCliente, setKilometrajeCliente] = useState<string>("");
  const [telefonoCliente, setTelefonoCliente] = useState<string>("");
  const [emailCliente, setEmailCliente] = useState<string>("");
  const [nombreManual, setNombreManual] = useState("");
  const [nitManual, setNitManual] = useState("");
  const [claseManual, setClaseManual] = useState("");
  const [modeloManual, setModeloManual] = useState("");
  const [yearManual, setYearManual] = useState("");
  const [observaciones, setObservaciones] = useState<string>("");
  const [agendarCita, setAgendarCita] = useState<boolean>(false);
  const [tipoMantenimiento, setTipoMantenimiento] = useState<string>("");
  const [adicionalSeleccionado, setAdicionalSeleccionado] = useState<string>("");

  const [repuestosState, setRepuestosState] = useState<RepuestoCotizacionRow[]>([]);
  const [manoObraState, setManoObraState] = useState<ManoObraCotizacionRow[]>([]);

  const [openPosibleRetorno, setOpenPosibleRetorno] = useState(false);
  const [posibleRetornoPlaca, setPosibleRetornoPlaca] = useState("");
  const [posibleRetornoBodega, setPosibleRetornoBodega] = useState<string>("");
  const [posibleRetornoTipo, setPosibleRetornoTipo] = useState<string>("");
  const [posibleRetornoObs, setPosibleRetornoObs] = useState("");
  const [posibleRetornoSubmitting, setPosibleRetornoSubmitting] = useState(false);

  const [openAdicionalModal, setOpenAdicionalModal] = useState(false);
  const [adicionalModalData, setAdicionalModalData] =
    useState<AdicionalesModalResponse | null>(null);
  const [adicionalModalLoading, setAdicionalModalLoading] = useState(false);
  const [alertaChecklist, setAlertaChecklist] =
    useState<AlertaChecklistLivianos | null>(null);
  const [alertaCamposNumericos, setAlertaCamposNumericos] = useState<string | null>(
    null,
  );

  const { user } = useAuth();

  const { showSuccess, showError } = useToast();

  const { data: initData, loading: loadingInit, error: errorInit } = useCotizadorLivianosInit();
  const { vehiculo, loading: loadingVehiculo, error: errorVehiculo } = useVehiculoPorPlaca(placaConsultada);
  const modoManual = Boolean(
    placaConsultada &&
      !vehiculo &&
      errorVehiculo === MENSAJE_PLACA_NO_REGISTRADA,
  );
  const descripcionClase =
    initData?.clases.find((c) => c.clase === claseManual)?.descripcion ?? "";
  const claseActiva = vehiculo?.clase ?? (modoManual ? claseManual || null : null);
  const yearActivo = vehiculo
    ? vehiculo.year
    : modoManual && yearManual.trim() !== "" && !Number.isNaN(Number(yearManual))
      ? Number(yearManual)
      : null;
  const { revisiones, loading: loadingRevisiones } = useRevisionesLivianos(claseActiva);
  const { modelos, loading: loadingModelos } = useModelosLivianos(
    modoManual && descripcionClase ? descripcionClase : null,
  );

  const kmActual = modoManual ? 0 : (vehiculo?.kilometraje ?? 0);
  const kmClienteValido =
    kilometrajeCliente.trim() !== "" &&
    !Number.isNaN(Number(kilometrajeCliente)) &&
    Number(kilometrajeCliente) > kmActual;

  const { detalle, loading: loadingDetalle } = useRevisionDetalleLivianos({
    bodega: bodegaSeleccionada,
    clase: claseActiva,
    revision: revisionSeleccionada,
    // Sólo cargamos la plantilla automática en MTTO GARANTÍA.
    kmClienteValido: kmClienteValido && tipoMantenimiento === "0",
    yearModel: yearActivo,
  });

  // Mostrar errores de búsqueda por placa como toast usando el sistema global
  useEffect(() => {
    if (errorVehiculo && errorVehiculo !== MENSAJE_PLACA_NO_REGISTRADA) {
      showError(errorVehiculo);
    }
  }, [errorVehiculo, showError]);

  const celularVehiculo = vehiculo?.celular ?? null;
  const mailVehiculo = vehiculo?.mail ?? null;
  const nitVehiculo = vehiculo?.nit ?? null;
  const hayVehiculo = !!vehiculo;

  // Legacy cargarClase: tel y mail van al value del input, no solo al placeholder.
  useEffect(() => {
    if (modoManual) return;
    if (!placaConsultada || !hayVehiculo) {
      setTelefonoCliente("");
      setEmailCliente("");
      setAlertaCamposNumericos(null);
      return;
    }
    const telefonoInicial = celularVehiculo?.toString().trim() ?? "";
    setTelefonoCliente(telefonoInicial);
    setEmailCliente(mailVehiculo?.toString().trim() ?? "");
    setAlertaCamposNumericos(
      mensajeCamposCotizacionConFormatoInvalido({
        nitCliente: nitVehiculo,
        telfCliente: telefonoInicial,
      }),
    );
  }, [placaConsultada, hayVehiculo, modoManual, celularVehiculo, mailVehiculo, nitVehiculo]);

  const limpiarFormularioCotizacion = useCallback(() => {
    setPlacaBusqueda("");
    setPlacaConsultada(null);
    setBodegaSeleccionada(null);
    setRevisionSeleccionada(null);
    setKilometrajeCliente("");
    setTelefonoCliente("");
    setEmailCliente("");
    setNombreManual("");
    setNitManual("");
    setClaseManual("");
    setModeloManual("");
    setYearManual("");
    setObservaciones("");
    setAgendarCita(false);
    setTipoMantenimiento("");
    setAdicionalSeleccionado("");
    setRepuestosState([]);
    setManoObraState([]);
    setOpenPosibleRetorno(false);
    setPosibleRetornoPlaca("");
    setPosibleRetornoBodega("");
    setPosibleRetornoTipo("");
    setPosibleRetornoObs("");
    setOpenAdicionalModal(false);
    setAdicionalModalData(null);
    setAdicionalRepuestosSeleccionados({});
    setAdicionalManoSeleccionados({});
    setAlertaChecklist(null);
    setAlertaCamposNumericos(null);
  }, []);

  // Cuando cambia la empresa seleccionada en el dashboard, reseteamos el submódulo
  useEffect(() => {
    limpiarFormularioCotizacion();
  }, [user?.empresa, limpiarFormularioCotizacion]);

  // Cuando cambia el tipo de mantenimiento, reseteamos selección y tablas
  useEffect(() => {
    // Si aún no hay vehículo cargado, no hacemos nada
    if (!vehiculo && !modoManual) return;

    setRevisionSeleccionada(null);
    setKilometrajeCliente("");
    setAgendarCita(false);
    setObservaciones("");
    setAdicionalSeleccionado("");
    setRepuestosState([]);
    setManoObraState([]);
    setAlertaChecklist(null);
  }, [tipoMantenimiento, vehiculo, modoManual]);

  useEffect(() => {
    if (!detalle) {
      setRepuestosState([]);
      setManoObraState([]);
      return;
    }

    const repuestos = (detalle.repuestos ?? []).map((r) => {
      const obligatorio =
        r.categoria === "MANDATORIO" || r.categoria === "MANDATORIO CODIESEL";
      return {
        ...r,
        obligatorio,
        autorizado: obligatorio,
      };
    });

    const manoObra = (detalle.manoObra ?? []).map((m) => ({
      ...m,
      autorizado: true,
    }));

    setRepuestosState(repuestos);
    setManoObraState(manoObra);
  }, [detalle]);

  const bodegasOptions = useMemo(() => {
    const raw = initData?.bodegas ?? [];
    // En el legacy para livianos sólo se muestran estas bodegas con estos labels.
    const labels: Record<number, string> = {
      1: "Girón Gasolina",
      6: "Barranca",
      7: "Rosita",
      8: "Cúcuta",
    };

    const filtered = raw.filter((b) => [1, 6, 7, 8].includes(Number(b.bodega)));

    return filtered.map((b) => ({
      ...b,
      descripcion: labels[b.bodega] ?? b.descripcion,
    }));
  }, [initData?.bodegas]);

  const handleBuscarVehiculo = (e: React.FormEvent) => {
    e.preventDefault();
    const normalizada = placaBusqueda.trim().toUpperCase();
    if (!normalizada) return;
    setPlacaConsultada(normalizada);
    setBodegaSeleccionada(null);
    setRevisionSeleccionada(null);
    setKilometrajeCliente("");
    setTelefonoCliente("");
    setEmailCliente("");
    setNombreManual("");
    setNitManual("");
    setClaseManual("");
    setModeloManual("");
    setYearManual("");
  };

  const handleSeleccionarBodega = (value: string) => {
    const num = Number(value);
    setBodegaSeleccionada(Number.isNaN(num) ? null : num);
  };

  const handleSeleccionarRevision = (value: string) => {
    const num = Number(value);
    setRevisionSeleccionada(Number.isNaN(num) ? null : num);
  };

  const totalRepuestos = useMemo(
    () =>
      (repuestosState ?? [])
        .filter((r) => r.autorizado)
        .reduce((acc, r) => acc + r.valor, 0),
    [repuestosState]
  );

  const totalManoObra = useMemo(
    () =>
      (manoObraState ?? [])
        .filter((m) => m.autorizado)
        .reduce((acc, m) => acc + m.valor_unitario, 0),
    [manoObraState]
  );

  const totalHoras = useMemo(
    () =>
      (manoObraState ?? [])
        .filter((m) => m.autorizado)
        .reduce((acc, m) => acc + (Number(m.cant_horas) || 0), 0),
    [manoObraState]
  );

  const totalGeneral = totalRepuestos + totalManoObra;

  const handleToggleRepuesto = (seq: number) => {
    const actual = (repuestosState ?? []).find((r) => r.seq === seq);
    if (!actual) return;

    if (
      actual.autorizado &&
      (actual.obligatorio || esCategoriaMandatorio(actual.categoria))
    ) {
      setAlertaChecklist({
        tipo: "mandatorio",
        seq,
        mensaje: mensajeAlertaMandatorio(actual.categoria),
      });
      return;
    }

    setRepuestosState((prev) =>
      prev.map((r) =>
        r.seq === seq ? { ...r, autorizado: !r.autorizado } : r,
      ),
    );
  };

  const handleToggleManoObra = (operacion: string) => {
    const actual = (manoObraState ?? []).find((m) => m.operacion === operacion);
    if (!actual) return;

    if (
      actual.autorizado &&
      esManoObraMantenimientoBloqueada(
        actual.descripcion_operacion ?? "",
        actual.operacion ?? "",
      )
    ) {
      setAlertaChecklist({
        tipo: "mo-bloqueo",
        mensaje: MSG_MO_MANTENIMIENTO,
      });
      return;
    }

    setManoObraState((prev) =>
      prev.map((m) =>
        m.operacion === operacion ? { ...m, autorizado: !m.autorizado } : m,
      ),
    );
  };

  const handleConfirmarAlertaChecklist = () => {
    if (alertaChecklist?.tipo === "mandatorio") {
      const seq = alertaChecklist.seq;
      setRepuestosState((prev) =>
        prev.map((r) =>
          r.seq === seq ? { ...r, autorizado: false } : r,
        ),
      );
    }
    setAlertaChecklist(null);
  };

  const handleAgregarAdicionalClick = async () => {
    if (tipoMantenimiento === "") {
      showError("Seleccione el tipo de mantenimiento.");
      return;
    }
    if (!adicionalSeleccionado) {
      showError("Seleccione el adicional.");
      return;
    }
    if (tipoMantenimiento === "0" && adicionalSeleccionado !== "2") {
      showError(
        "Solo puedes agregar Diagnóstico como adicional cuando el tipo de mantenimiento es MTTO GARANTÍA.",
      );
      return;
    }
    if (!vehiculo?.clase && !claseManual) {
      showError("Seleccione bodega y la clase del vehículo.");
      return;
    }
    if (bodegaSeleccionada == null) {
      showError("Seleccione bodega y asegure tener datos del vehículo.");
      return;
    }
    if (modoManual && !yearActivo) {
      showError("Indique el año del vehículo para calcular los precios.");
      return;
    }
    const claseAdicional = vehiculo?.clase ?? claseManual;
    const yearAdicional = vehiculo?.year ?? (yearActivo as number);
    setAdicionalModalLoading(true);
    try {
      const data = await cotizadorLivianosService.getAdicionalesModal({
        clase: claseAdicional,
        bodega: bodegaSeleccionada,
        adicional: Number(adicionalSeleccionado),
        year: yearAdicional,
      });
      setAdicionalModalData(data);
      setOpenAdicionalModal(true);
    } catch (e: unknown) {
      showError(getErrorMessage(e, "No se pudieron cargar los datos del adicional."));
    } finally {
      setAdicionalModalLoading(false);
    }
  };

  const yearActual = new Date().getFullYear();
  const vehiculoYear = vehiculo?.year ?? yearActual;
  const usarValorMenos5 = yearActual - vehiculoYear <= 5;

  const handleAgregarManoObraAdicional = (mo: ManoObraAdicionalModal) => {
    const valor = usarValorMenos5 ? Number(mo.valor_menos_5anos) : Number(mo.valor_mas_5anos);
    setManoObraState((prev) => [
      ...prev,
      {
        operacion: mo.operacion,
        descripcion_operacion: mo.operacion,
        valor_unitario: valor,
        cant_horas: Number(mo.tiempo) || 0,
        autorizado: true,
        adicional: mo.name_adicional ?? "Adicional",
      },
    ]);
    showSuccess(`Operación "${mo.operacion}" agregada a la cotización.`);
  };

  const [adicionalRepuestosSeleccionados, setAdicionalRepuestosSeleccionados] = useState<
    Record<string, boolean>
  >({});
  const [adicionalManoSeleccionados, setAdicionalManoSeleccionados] = useState<
    Record<string, boolean>
  >({});

  const totalModalRepuestos = useMemo(() => {
    if (!adicionalModalData?.repuestos?.length) return 0;
    return adicionalModalData.repuestos.reduce((acc, r) => {
      const key = String(r.codigo);
      if (!adicionalRepuestosSeleccionados[key]) return acc;
      const precio = Number(r.Valor ?? r.valor ?? 0);
      const desc = Number(r.descuento ?? 0) / 100;
      const precioConDesc = Math.round(precio * (1 - desc));
      return acc + precioConDesc;
    }, 0);
  }, [adicionalModalData?.repuestos, adicionalRepuestosSeleccionados]);

  const totalModalManoObra = useMemo(() => {
    if (!adicionalModalData?.manoObra?.length) return 0;
    return adicionalModalData.manoObra.reduce((acc, mo) => {
      const key = String(mo.id ?? mo.operacion);
      if (!adicionalManoSeleccionados[key]) return acc;
      const precioBase = usarValorMenos5
        ? Number(mo.valor_menos_5anos ?? 0)
        : Number(mo.valor_mas_5anos ?? 0);
      const desc = Number(mo.descuento ?? 0) / 100;
      const precioConDesc = Math.round(precioBase * (1 - desc));
      return acc + precioConDesc;
    }, 0);
  }, [adicionalModalData?.manoObra, adicionalManoSeleccionados, usarValorMenos5]);

  const handleAgregarAdicionalSeleccionados = () => {
    if (!adicionalModalData) return;

    const nuevosRepuestos = (adicionalModalData.repuestos ?? []).filter((r) =>
      adicionalRepuestosSeleccionados[String(r.codigo)],
    );
    const nuevosManos = (adicionalModalData.manoObra ?? []).filter((m) => {
      const key = String(m.id ?? m.operacion);
      return adicionalManoSeleccionados[key];
    });

    if (!nuevosRepuestos.length && !nuevosManos.length) {
      showError("Seleccione al menos un repuesto o una mano de obra del adicional.");
      return;
    }

    setRepuestosState((prev) => {
      const baseSeq =
        prev && prev.length && prev[prev.length - 1]?.seq != null
          ? Number(prev[prev.length - 1].seq)
          : 0;
      let offset = 1;
      const agregados = nuevosRepuestos.map((r) => {
        const precioBase = Number(r.Valor ?? r.valor ?? 0);
        const desc = Number(r.descuento ?? 0) / 100;
        const valor = Math.round(precioBase * (1 - desc));
        const seq = baseSeq + offset++;
        return {
          seq,
          codigo: r.codigo,
          descripcion: r.descripcion,
          cantidad: Number(r.cantidad ?? 1),
          categoria: r.categoria ?? "ADICIONAL",
          unidades_disponibles: Number(r.unidades_disponibles ?? 0),
          valor,
          autorizado: true,
          obligatorio: false,
          adicional: r.name_adicional ?? "Adicional",
        };
      });
      return [...prev, ...agregados];
    });

    setManoObraState((prev) => {
      const agregados = nuevosManos.map((mo) => {
        const precioBase = usarValorMenos5
          ? Number(mo.valor_menos_5anos ?? 0)
          : Number(mo.valor_mas_5anos ?? 0);
        const desc = Number(mo.descuento ?? 0) / 100;
        const valor = Math.round(precioBase * (1 - desc));
        return {
          operacion: mo.operacion,
          descripcion_operacion: mo.operacion,
          valor_unitario: valor,
          cant_horas: Number(mo.tiempo ?? mo.cant_horas ?? 0),
          autorizado: true,
          adicional: mo.name_adicional ?? "Adicional",
        };
      });
      return [...prev, ...agregados];
    });

    setAdicionalRepuestosSeleccionados({});
    setAdicionalManoSeleccionados({});
    setOpenAdicionalModal(false);
    setAdicionalModalData(null);
    showSuccess("Adicional agregado a la cotización.");
  };

  const guardarMutation = useMutation({
    mutationFn: async () => {
      if (modoManual) {
        if (
          !placaConsultada ||
          !claseManual ||
          !descripcionClase ||
          !modeloManual ||
          !yearActivo ||
          bodegaSeleccionada == null ||
          revisionSeleccionada == null ||
          !kmClienteValido
        ) {
          throw new Error(
            "Para una placa no registrada indique clase, modelo, año, bodega, revisión y kilometraje.",
          );
        }
      } else if (!vehiculo || bodegaSeleccionada == null || revisionSeleccionada == null) {
        throw new Error("Faltan datos para guardar la cotización.");
      }

      if (tipoMantenimiento === "0" && !detalle) {
        throw new Error(
          "No se pudo cargar el detalle base de la cotización. Verifique bodega, revisión y kilometraje.",
        );
      }

      if (
        tipoMantenimiento === "1" &&
        (!repuestosState?.length && !manoObraState?.length)
      ) {
        throw new Error(
          "En MTTO A LA MEDIDA debe agregar al menos un repuesto o una mano de obra antes de guardar.",
        );
      }

      const mensajeCampos = mensajeCamposCotizacionInvalidos({
        nitCliente: modoManual ? nitManual.trim() || "0" : vehiculo!.nit,
        telfCliente: modoManual
          ? telefonoCliente.trim() || "0"
          : telefonoCliente || vehiculo!.celular || null,
      });
      if (mensajeCampos) {
        setAlertaCamposNumericos(mensajeCampos);
        throw new Error(mensajeCampos);
      }

      const kmClienteNumber = Number(
        kilometrajeCliente || (modoManual ? 0 : vehiculo?.kilometraje),
      );

      const general = modoManual
        ? {
            nombreCliente: nombreManual.trim(),
            nitCliente: nitManual.trim() || "0",
            telfCliente: telefonoCliente.trim() || "0",
            placa: placaConsultada as string,
            clase: claseManual,
            descripcion: descripcionClase,
            des_modelo: modeloManual,
            kilometraje_actual: 0,
            kilometraje_estimado: 0,
            kilometraje_cliente: Number.isFinite(kmClienteNumber)
              ? kmClienteNumber
              : 0,
            bodega: bodegaSeleccionada ?? 0,
            revision: revisionSeleccionada ?? 0,
            emailCliente: emailCliente.trim(),
            usuario: 0,
            observaciones: observaciones || null,
            estado: agendarCita ? 1 : 0,
            tipoMantenimiento:
              tipoMantenimiento === "" ? null : Number(tipoMantenimiento),
          }
        : {
            nombreCliente: vehiculo!.cliente,
            nitCliente: vehiculo!.nit,
            telfCliente: telefonoCliente || vehiculo!.celular || null,
            placa: vehiculo!.placa,
            clase: vehiculo!.clase,
            descripcion: vehiculo!.descripcion,
            des_modelo: vehiculo!.des_modelo,
            kilometraje_actual: vehiculo!.kilometraje,
            kilometraje_estimado: vehiculo!.km_estimado,
            kilometraje_cliente: kmClienteNumber,
            bodega: bodegaSeleccionada as number,
            revision: revisionSeleccionada as number,
            emailCliente: emailCliente || vehiculo!.mail || null,
            usuario: 0,
            observaciones: observaciones || null,
            estado: agendarCita ? 1 : 0,
            tipoMantenimiento:
              tipoMantenimiento === "" ? null : Number(tipoMantenimiento),
          };

      const repuestos = (repuestosState ?? []).map((r) => ({
        codigo: r.codigo,
        descripcion: r.descripcion,
        cantidad: r.cantidad,
        categoria: r.categoria,
        uni_disponibles: r.unidades_disponibles,
        valor: r.valor,
        estado: r.autorizado ? 1 : 0,
        adicional: r.adicional ?? null,
      }));

      const manoObra = (manoObraState ?? []).map((m) => ({
        mtto: m.operacion,
        valor: m.valor_unitario,
        estado: m.autorizado ? 1 : 0,
        cant_horas: m.cant_horas ?? null,
        adicional: m.adicional ?? null,
      }));

      const { idCotizacion } = await cotizadorLivianosService.crearCotizacion({
        general,
        repuestos,
        manoObra,
      });

      // Enviar correo de cotización usando el servicio compartido
      const emailResult = await cotizadorLivianosService.enviarEmailCotizacion({
        idCotizacion,
        placa: modoManual ? (placaConsultada as string) : vehiculo!.placa,
        estado: agendarCita ? 1 : 0,
      });

      return {
        idCotizacion,
        emailResult,
        placa: general.placa,
        empresa: user?.empresa ?? null,
      };
    },
    onSuccess: (data) => {
      limpiarFormularioCotizacion();
      const mensaje = data.emailResult?.ok
        ? `Cotización guardada y correo enviado correctamente (ID #${data.idCotizacion}).`
        : `Cotización guardada (ID #${data.idCotizacion}). Aviso al enviar correo: ${data.emailResult?.message}`;
      showSuccess(mensaje, {
        persistir: true,
        acciones: [
          {
            label: "Ver",
            tono: "secundario",
            cerrar: false,
            onClick: () =>
              abrirPdfCotizacionLivianos({
                idCotizacion: data.idCotizacion,
                placa: data.placa,
                empresa: data.empresa,
              }),
          },
          { label: "OK" },
        ],
      });
    },
    onError: (error: unknown) => {
      const mensaje = getErrorMessage(error, "No se pudo guardar la cotización.");
      if (mensaje.includes("actualice el dato en el DMS")) {
        setAlertaCamposNumericos(mensaje);
        return;
      }
      showError(mensaje);
    },
  });

  if (blocked) return null;

  return (
    <div data-testid="cotizar-livianos-page" className="space-y-6">
      <PageTitleRow
        title="Cotizador Livianos"
        description="Busca un vehículo por placa, selecciona la revisión y genera el detalle base de la cotización para livianos."
      />

      {/* Fila de búsqueda por placa */}
      <motion.form
        onSubmit={handleBuscarVehiculo}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-2xl shadow-lg border border-gray-100 p-3 sm:p-5 flex flex-col sm:flex-row sm:items-end gap-4"
      >
        <div className="flex-1">
          <label
            htmlFor="cotizar-livianos-placa"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            Placa del vehículo
          </label>
          <input
            id="cotizar-livianos-placa"
            data-testid="cotizar-livianos-placa"
            type="text"
            value={placaBusqueda}
            onChange={(e) => setPlacaBusqueda(e.target.value.toUpperCase())}
            placeholder="Ej: ABC123"
            className="block w-full border border-gray-300 rounded-xl p-2.5 focus:ring-1 focus:ring-(--color-primary) focus:border-(--color-primary) outline-none transition-all text-sm bg-white tracking-widest uppercase"
          />
        </div>
        <button
          type="submit"
          disabled={loadingVehiculo || !placaBusqueda.trim()}
          className="inline-flex w-full sm:w-auto items-center justify-center gap-2 brand-bg brand-bg-hover text-white px-5 py-2.5 rounded-xl font-medium shadow-md hover:shadow-lg disabled:opacity-60 disabled:cursor-not-allowed"
        >
          <Search size={18} />
          <span>{loadingVehiculo ? "Buscando..." : "Buscar"}</span>
        </button>
      </motion.form>

      {/* Estado de carga / error inicial */}
      {loadingInit && (
        <div className="text-sm text-gray-500">
          Cargando configuración inicial del cotizador...
        </div>
      )}
      {errorInit && (
        <div className="text-sm text-red-500">
          {errorInit}
        </div>
      )}

      {/* Datos del vehículo: maestro o captura manual si la placa no existe */}
      {(vehiculo || modoManual) && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl shadow-lg border border-gray-100 p-3 sm:p-4 md:p-6 space-y-4"
        >
          <h2 className="text-xl font-semibold text-gray-900">
            Datos del vehículo
          </h2>
          {modoManual && (
            <p className="text-sm text-gray-700 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2">
              La placa <span className="font-medium">{placaConsultada}</span> no está registrada.
              Complete clase, modelo, año, bodega, revisión y kilometraje para cargar el trabajo del vehículo. Cliente, documento, teléfono y correo son opcionales. El vehículo no se crea en el maestro.
            </p>
          )}
          {vehiculo ? (
          <div className="app-form-grid-3 text-sm">
            <div>
              <p className="text-gray-500">Cliente</p>
              <p className="font-medium text-gray-900">{vehiculo.cliente}</p>
            </div>
            <div>
              <p className="text-gray-500">Doc. Cliente</p>
              <p className="font-medium text-gray-900">{vehiculo.nit}</p>
            </div>
            <div>
              <p className="text-gray-500">Placa</p>
              <p className="font-medium text-gray-900">{vehiculo.placa}</p>
            </div>
            <div>
              <p className="text-gray-500">Clase</p>
              <p className="font-medium text-gray-900">
                {vehiculo.clase} - {vehiculo.descripcion}
              </p>
            </div>
            <div>
              <p className="text-gray-500">Modelo</p>
              <p className="font-medium text-gray-900">
                {vehiculo.des_modelo} ({vehiculo.year})
              </p>
            </div>
            <div>
              <p className="text-gray-500">Kilometraje actual</p>
              <p className="font-medium text-gray-900">
                {new Intl.NumberFormat("es-CO").format(vehiculo.kilometraje)} km
              </p>
            </div>
            <div>
              <p className="text-gray-500">Kilometraje estimado</p>
              <p className="font-medium text-gray-900">
                {vehiculo.km_estimado != null
                  ? `${new Intl.NumberFormat("es-CO").format(vehiculo.km_estimado)} km`
                  : "N/A"}
              </p>
            </div>
          </div>
          ) : (
          <div className="app-form-grid-3 text-sm">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="cotizar-livianos-nombre">
                Cliente
              </label>
              <input
                id="cotizar-livianos-nombre"
                type="text"
                className="block w-full border border-gray-300 rounded-xl p-2.5 text-sm bg-white focus:ring-1 focus:ring-(--color-primary) focus:border-(--color-primary) outline-none transition-all"
                value={nombreManual}
                onChange={(e) => setNombreManual(e.target.value)}
                placeholder="Nombre del cliente"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="cotizar-livianos-nit">
                Doc. Cliente
              </label>
              <input
                id="cotizar-livianos-nit"
                type="text"
                inputMode="numeric"
                className="block w-full border border-gray-300 rounded-xl p-2.5 text-sm bg-white focus:ring-1 focus:ring-(--color-primary) focus:border-(--color-primary) outline-none transition-all"
                value={nitManual}
                onChange={(e) => setNitManual(e.target.value)}
                placeholder="NIT o cédula"
              />
              {mensajeCampoBigIntInvalido(nitManual.trim() || null, "El documento del cliente") &&
              nitManual.trim() !== "" ? (
                <p className="mt-1 text-sm text-red-500">
                  {mensajeCampoBigIntInvalido(nitManual, "El documento del cliente")}
                </p>
              ) : null}
            </div>
            <div>
              <p className="text-gray-500">Placa</p>
              <p className="font-medium text-gray-900">{placaConsultada}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="cotizar-livianos-clase">
                Clase <span className="text-red-500">*</span>
              </label>
              <select
                id="cotizar-livianos-clase"
                className="block w-full border border-gray-300 rounded-xl p-2.5 text-sm bg-white focus:ring-1 focus:ring-(--color-primary) focus:border-(--color-primary) outline-none transition-all"
                value={claseManual}
                onChange={(e) => {
                  setClaseManual(e.target.value);
                  setModeloManual("");
                  setRevisionSeleccionada(null);
                }}
              >
                <option value="">Seleccione una clase</option>
                {initData?.clases.map((c) => (
                  <option key={c.clase} value={c.clase}>
                    {c.descripcion}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="cotizar-livianos-modelo">
                Modelo <span className="text-red-500">*</span>
              </label>
              <select
                id="cotizar-livianos-modelo"
                className="block w-full border border-gray-300 rounded-xl p-2.5 text-sm bg-white focus:ring-1 focus:ring-(--color-primary) focus:border-(--color-primary) outline-none transition-all"
                value={modeloManual}
                onChange={(e) => setModeloManual(e.target.value)}
                disabled={!claseManual || loadingModelos}
              >
                <option value="">
                  {loadingModelos ? "Cargando modelos..." : "Seleccione un modelo"}
                </option>
                {modelos.map((modelo) => (
                  <option key={modelo} value={modelo}>
                    {modelo}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="cotizar-livianos-anio">
                Año <span className="text-red-500">*</span>
              </label>
              <input
                id="cotizar-livianos-anio"
                type="number"
                min={1980}
                max={2100}
                className="block w-full border border-gray-300 rounded-xl p-2.5 text-sm bg-white focus:ring-1 focus:ring-(--color-primary) focus:border-(--color-primary) outline-none transition-all"
                value={yearManual}
                onChange={(e) => setYearManual(e.target.value)}
                placeholder="Ej: 2020"
              />
            </div>
          </div>
          )}

          {/* Prepagado y tipo de mantenimiento */}
          <div className="app-form-grid-3 pt-4 border-t border-gray-100">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Prepagado
              </label>
              <input
                type="text"
                readOnly
                className="block w-full border border-gray-300 rounded-xl p-2.5 text-sm bg-gray-50 text-gray-700 cursor-not-allowed"
                value={vehiculo?.prepagado ?? ""}
                placeholder="Sin información de prepagado"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Tipo de mantenimiento
              </label>
              <select
                className="block w-full border border-gray-300 rounded-xl p-2.5 text-sm bg-white focus:ring-1 focus:ring-(--color-primary) focus:border-(--color-primary) outline-none transition-all"
                value={tipoMantenimiento}
                onChange={(e) => setTipoMantenimiento(e.target.value)}
              >
                <option value="">Seleccione una opción</option>
                <option value="0">MTTO GARANTÍA</option>
                <option value="1">MTTO A LA MEDIDA</option>
              </select>
            </div>
            <div className="flex items-end">
              <button
                type="button"
                onClick={() => {
                  setPosibleRetornoPlaca(vehiculo?.placa ?? placaConsultada ?? "");
                  setPosibleRetornoBodega("");
                  setPosibleRetornoTipo("");
                  setPosibleRetornoObs("");
                  setOpenPosibleRetorno(true);
                }}
                className="inline-flex w-full sm:w-auto items-center justify-center px-4 py-2.5 rounded-xl text-sm font-medium border border-(--color-primary) text-(--color-primary) hover:bg-(--color-primary) hover:text-white transition-colors shadow-sm"
              >
                POSIBLE RETORNO
              </button>
            </div>
          </div>

          {/* Selección de bodega y revisión */}
          <div className="app-form-grid-2 pt-4 border-t border-gray-100">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Bodega <span className="text-red-500">*</span>
              </label>
              <select
                className="block w-full border border-gray-300 rounded-xl p-2.5 text-sm bg-white focus:ring-1 focus:ring-(--color-primary) focus:border-(--color-primary) outline-none transition-all"
                value={bodegaSeleccionada ?? ""}
                onChange={(e) => handleSeleccionarBodega(e.target.value)}
              >
                <option value="">Selecciona una bodega</option>
                {bodegasOptions.map((b) => (
                  <option key={b.bodega} value={b.bodega}>
                    {b.bodega} - {b.descripcion}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Revisión <span className="text-red-500">*</span>
              </label>
              <select
                className="block w-full border border-gray-300 rounded-xl p-2.5 text-sm bg-white focus:ring-1 focus:ring-(--color-primary) focus:border-(--color-primary) outline-none transition-all"
                value={revisionSeleccionada ?? ""}
                onChange={(e) => handleSeleccionarRevision(e.target.value)}
                disabled={loadingRevisiones || !revisiones?.length}
              >
                <option value="">
                  {loadingRevisiones ? "Cargando revisiones..." : "Selecciona una revisión"}
                </option>
                {revisiones?.map((r) => {
                  const revValue = r.revision;
                  const label =
                    revValue === 0 ? "REVISIÓN A LA MEDIDA" : String(revValue);
                  return (
                    <option key={revValue} value={revValue}>
                      {label}
                    </option>
                  );
                })}
              </select>
            </div>
          </div>

          {/* Datos adicionales de la cotización */}
          <div className="app-form-grid-3 pt-4 border-t border-gray-100">
            <div>
              <label
                className="block text-sm font-medium text-gray-700 mb-1"
                htmlFor="cotizar-livianos-telefono"
              >
                Teléfono cliente
              </label>
              <input
                id="cotizar-livianos-telefono"
                type="tel"
                inputMode="numeric"
                className="block w-full border border-gray-300 rounded-xl p-2.5 text-sm bg-white focus:ring-1 focus:ring-(--color-primary) focus:border-(--color-primary) outline-none transition-all"
                value={telefonoCliente}
                onChange={(e) => setTelefonoCliente(e.target.value)}
                placeholder={vehiculo?.celular || "Teléfono"}
              />
              {telefonoCliente.trim() !== "" &&
              mensajeCampoBigIntInvalido(telefonoCliente, "El teléfono del cliente") ? (
                <p className="mt-1 text-sm text-red-500">
                  {mensajeCampoBigIntInvalido(telefonoCliente, "El teléfono del cliente")}
                </p>
              ) : null}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email cliente
              </label>
              <input
                type="email"
                className="block w-full border border-gray-300 rounded-xl p-2.5 text-sm bg-white focus:ring-1 focus:ring-(--color-primary) focus:border-(--color-primary) outline-none transition-all"
                value={emailCliente}
                onChange={(e) => setEmailCliente(e.target.value)}
                placeholder={vehiculo?.mail || "correo@cliente.com"}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Kilometraje ingresado por el cliente <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                className="block w-full border border-gray-300 rounded-xl p-2.5 text-sm bg-white focus:ring-1 focus:ring-(--color-primary) focus:border-(--color-primary) outline-none transition-all"
                value={kilometrajeCliente}
                onChange={(e) => setKilometrajeCliente(e.target.value)}
                placeholder="Ej: 50000 (debe ser mayor al km actual)"
              />
            </div>
          </div>

          <div className="app-form-grid-3 pt-4">
            <div className="xl:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Observaciones
              </label>
              <textarea
                className="block w-full border border-gray-300 rounded-xl p-2.5 text-sm bg-white focus:ring-1 focus:ring-(--color-primary) focus:border-(--color-primary) outline-none transition-all min-h-[60px]"
                value={observaciones}
                onChange={(e) => setObservaciones(e.target.value)}
                placeholder="Notas adicionales sobre la cotización..."
              />
            </div>
            <div className="flex flex-col justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  className="rounded border-gray-300 text-(--color-primary) focus:ring-(--color-primary)"
                  checked={agendarCita}
                  onChange={(e) => setAgendarCita(e.target.checked)}
                />
                <span>Marcar cotización como agendada</span>
              </label>
              <button
                type="button"
                onClick={() => guardarMutation.mutate()}
                disabled={
                  guardarMutation.isPending ||
                  (modoManual &&
                    (!placaConsultada ||
                      !claseManual ||
                      !modeloManual ||
                      !yearActivo)) ||
                  bodegaSeleccionada == null ||
                  revisionSeleccionada == null ||
                  !kmClienteValido ||
                  (tipoMantenimiento === "0"
                    ? !detalle
                    : !(repuestosState?.length || manoObraState?.length))
                }
                className="inline-flex items-center justify-center gap-2 brand-bg brand-bg-hover text-white px-4 py-2.5 rounded-xl text-sm font-medium shadow-md hover:shadow-lg disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <Save size={16} />
                <span>{guardarMutation.isPending ? "Guardando..." : "Guardar cotización"}</span>
              </button>
            </div>
          </div>

          {/* Adicionales */}
          <div className="app-form-grid-3 pt-4 border-t border-gray-100">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Adicional
              </label>
              <select
                className="block w-full border border-gray-300 rounded-xl p-2.5 text-sm bg-white focus:ring-1 focus:ring-(--color-primary) focus:border-(--color-primary) outline-none transition-all"
                value={adicionalSeleccionado}
                onChange={(e) => setAdicionalSeleccionado(e.target.value)}
              >
                <option value="">Seleccione un adicional</option>
                {initData?.adicionales?.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.adicional}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-end">
              <button
                type="button"
                onClick={handleAgregarAdicionalClick}
                disabled={!adicionalSeleccionado || adicionalModalLoading}
                className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl text-sm font-medium border border-(--color-primary) brand-bg brand-bg-hover text-white shadow-md hover:shadow-lg disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {adicionalModalLoading ? "Cargando..." : "Agregar adicional"}
              </button>
            </div>
          </div>
        </motion.div>
      )}

      {/* Loader local: se muestra al traer detalle (bodega + revisión + km cliente válidos) */}
      {kmClienteValido &&
        tipoMantenimiento === "0" &&
        bodegaSeleccionada != null &&
        revisionSeleccionada != null &&
        loadingDetalle && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="bg-white rounded-2xl shadow-lg border border-gray-100 p-8 flex flex-col items-center justify-center gap-4 min-h-[200px]"
        >
          <div className="w-8 h-8 border-2 border-(--color-primary) border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-gray-600">Cargando detalle de cotización (repuestos y mano de obra)...</p>
        </motion.div>
      )}

      {/* Tabla con detalle de repuestos y mano de obra.
          En MTTO GARANTÍA se alimenta desde la plantilla (detalle).
          En MTTO A LA MEDIDA se alimenta sólo con los adicionales que agregue el usuario. */}
      {!loadingDetalle &&
        (tipoMantenimiento === "0"
          ? !!detalle
          : !!(repuestosState?.length || manoObraState?.length)) && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl shadow-lg border border-gray-100 p-3 sm:p-4 md:p-6 space-y-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <h2 className="text-xl font-semibold text-gray-900">
              Detalle de cotización (repuestos y mano de obra)
            </h2>
            <div className="text-sm text-gray-700 space-y-1 md:text-right">
              <p>
                <span className="font-medium">Total repuestos: </span>
                {new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", minimumFractionDigits: 0 }).format(
                  totalRepuestos
                )}
              </p>
              <p>
                <span className="font-medium">Total horas agendadas: </span>
                {new Intl.NumberFormat("es-CO", {
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 2,
                }).format(totalHoras)}
              </p>
              <p>
                <span className="font-medium">Total mano de obra: </span>
                {new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", minimumFractionDigits: 0 }).format(
                  totalManoObra
                )}
              </p>
              <p className="text-base">
                <span className="font-semibold">Total general: </span>
                <span className="brand-text font-bold">
                  {new Intl.NumberFormat("es-CO", {
                    style: "currency",
                    currency: "COP",
                    minimumFractionDigits: 0,
                  }).format(totalGeneral)}
                </span>
              </p>
            </div>
          </div>

          {/* Repuestos */}
          <div className="app-table-scroll">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b-2 border-(--color-primary)">
                  <th className="text-left py-2 px-3">Código</th>
                  <th className="text-left py-2 px-3">Descripción</th>
                  <th className="text-center py-2 px-3">Cant.</th>
                  <th className="text-left py-2 px-3">Categoría</th>
                  <th className="text-center py-2 px-3">Und. disp.</th>
                  <th className="text-center py-2 px-3">Estado</th>
                  <th className="text-center py-2 px-3">Opción</th>
                  <th className="text-right py-2 px-3">Valor</th>
                </tr>
              </thead>
              <tbody>
                {(repuestosState ?? []).map((r) => (
                  <tr key={r.seq ?? r.codigo} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-2 px-3">{r.codigo}</td>
                    <td className="py-2 px-3">{r.descripcion}</td>
                    <td className="py-2 px-3 text-center">{r.cantidad}</td>
                    <td className="py-2 px-3">{r.categoria}</td>
                    <td className="py-2 px-3 text-center">{r.unidades_disponibles}</td>
                    <td className="py-2 px-3 text-center">
                      {r.autorizado ? "Autorizado" : "No autorizado"}
                    </td>
                    <td className="py-2 px-3 text-center">
                      <input
                        type="checkbox"
                        className="rounded border-gray-300 text-(--color-primary) focus:ring-(--color-primary)"
                        checked={!!r.autorizado}
                        onChange={() => handleToggleRepuesto(r.seq)}
                      />
                    </td>
                    <td className="py-2 px-3 text-right">
                      {new Intl.NumberFormat("es-CO", {
                        style: "currency",
                        currency: "COP",
                        minimumFractionDigits: 0,
                      }).format(r.valor)}
                    </td>
                  </tr>
                ))}
                {!(repuestosState ?? []).length && (
                  <tr>
                    <td colSpan={8} className="py-3 px-3 text-center text-gray-500">
                      {tipoMantenimiento === "1"
                        ? "No hay repuestos agregados. Usa el panel de adicionales para añadirlos."
                        : "No hay repuestos configurados para esta revisión."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Mano de obra */}
          <div className="app-table-scroll">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b-2 border-(--color-primary)">
                  <th className="text-left py-2 px-3">Operación</th>
                  <th className="text-left py-2 px-3">Descripción</th>
                  <th className="text-center py-2 px-3">Horas</th>
                  <th className="text-center py-2 px-3">Estado</th>
                  <th className="text-center py-2 px-3">Opción</th>
                  <th className="text-right py-2 px-3">Valor (≤ 5 años)</th>
                </tr>
              </thead>
              <tbody>
                {(manoObraState ?? []).map((m) => (
                  <tr key={m.operacion} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-2 px-3">{m.operacion}</td>
                    <td className="py-2 px-3">{m.descripcion_operacion}</td>
                    <td className="py-2 px-3 text-center">{m.cant_horas}</td>
                    <td className="py-2 px-3 text-center">
                      {m.autorizado ? "Autorizado" : "No autorizado"}
                    </td>
                    <td className="py-2 px-3 text-center">
                      <input
                        type="checkbox"
                        className="rounded border-gray-300 text-(--color-primary) focus:ring-(--color-primary)"
                        checked={!!m.autorizado}
                        onChange={() => handleToggleManoObra(m.operacion)}
                      />
                    </td>
                    <td className="py-2 px-3 text-right">
                      {new Intl.NumberFormat("es-CO", {
                        style: "currency",
                        currency: "COP",
                        minimumFractionDigits: 0,
                      }).format(m.valor_unitario)}
                    </td>
                  </tr>
                ))}
                {!(manoObraState ?? []).length && (
                  <tr>
                    <td colSpan={6} className="py-3 px-3 text-center text-gray-500">
                      No hay mano de obra configurada para esta revisión.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

        </motion.div>
      )}

      {/* Error específico de búsqueda por placa */}
      {errorVehiculo && !modoManual && (
        <div className="text-sm text-red-500">
          {errorVehiculo}
        </div>
      )}

      {/* Modal Agregar adicionales */}
      {openAdicionalModal && adicionalModalData && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-3 sm:p-4 md:p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Agregar adicionales</h3>

            {/* Caso 1: adicionales solo de mano de obra (Diagnóstico u otros que no tienen repuestos) */}
            {(adicionalModalData.soloManoObra || adicionalSeleccionado === "2") &&
            adicionalModalData.manoObra?.length > 0 ? (
              <div className="space-y-4">
                <p className="text-sm text-gray-600">MANO DE OBRA</p>
                <div className="app-table-scroll">
                  <table className="w-full min-w-[640px] text-sm border border-gray-200 rounded-lg overflow-hidden">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-200">
                        <th className="text-left py-2 px-3">Operación</th>
                        <th className="text-center py-2 px-3">Tiempo</th>
                        <th className="text-center py-2 px-3">Descuento</th>
                        <th className="text-right py-2 px-3">Precio</th>
                        <th className="text-right py-2 px-3">Precio con descuento</th>
                        <th className="text-center py-2 px-3"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {adicionalModalData.manoObra.map((mo) => {
                        const precio = usarValorMenos5
                          ? Number(mo.valor_menos_5anos ?? 0)
                          : Number(mo.valor_mas_5anos ?? 0);
                        const desc = Number(mo.descuento ?? 0) / 100;
                        const precioConDesc = Math.round(precio * (1 - desc));
                        return (
                          <tr
                            key={mo.id ?? mo.operacion}
                            className="border-b border-gray-100 hover:bg-gray-50"
                          >
                            <td className="py-2 px-3">{mo.operacion}</td>
                            <td className="py-2 px-3 text-center">{Number(mo.tiempo)}</td>
                            <td className="py-2 px-3 text-center">
                              {Number(mo.descuento ?? 0)}%
                            </td>
                            <td className="py-2 px-3 text-right">
                              {new Intl.NumberFormat("es-CO", {
                                minimumFractionDigits: 0,
                              }).format(precio)}
                            </td>
                            <td className="py-2 px-3 text-right">
                              {new Intl.NumberFormat("es-CO", {
                                minimumFractionDigits: 0,
                              }).format(precioConDesc)}
                            </td>
                            <td className="py-2 px-3 text-center">
                              <button
                                type="button"
                                onClick={() => handleAgregarManoObraAdicional(mo)}
                                className="px-3 py-1.5 rounded-lg text-xs font-medium brand-bg brand-bg-hover text-white"
                              >
                                Agregar
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : adicionalModalData.repuestos?.length > 0 || adicionalModalData.manoObra?.length > 0 ? (
              // Caso 2: MTTO A LA MEDIDA (u otros adicionales con repuestos y/o mano de obra)
              <div className="space-y-6">
                {adicionalModalData.repuestos?.length > 0 && (
                  <div className="space-y-3">
                    <p className="text-sm font-medium text-gray-700">Repuestos del adicional</p>
                    <div className="app-table-scroll">
                      <table className="w-full min-w-[640px] text-sm border border-gray-200 rounded-lg overflow-hidden">
                        <thead>
                          <tr className="bg-gray-50 border-b border-gray-200 text-center">
                            <th className="py-2 px-3 text-left">Código</th>
                            <th className="py-2 px-3 text-left">Descripción</th>
                            <th className="py-2 px-3">Cantidad</th>
                            <th className="py-2 px-3">Descuento</th>
                            <th className="py-2 px-3 text-right">Precio</th>
                            <th className="py-2 px-3 text-right">Precio con descuento</th>
                            <th className="py-2 px-3">Und. disp.</th>
                            <th className="py-2 px-3">Agregar</th>
                          </tr>
                        </thead>
                        <tbody>
                          {adicionalModalData.repuestos.map((r) => {
                            const precio = Number(r.Valor ?? r.valor ?? 0);
                            const desc = Number(r.descuento ?? 0) / 100;
                            const precioConDesc = Math.round(precio * (1 - desc));
                            const key = String(r.codigo);
                            const checked = !!adicionalRepuestosSeleccionados[key];
                            return (
                              <tr
                                key={key}
                                className="border-b border-gray-100 hover:bg-gray-50"
                              >
                                <td className="py-2 px-3">{r.codigo}</td>
                                <td className="py-2 px-3">{r.descripcion}</td>
                                <td className="py-2 px-3 text-center">
                                  {Number(r.cantidad ?? 1)}
                                </td>
                                <td className="py-2 px-3 text-center">
                                  {Number(r.descuento ?? 0)}%
                                </td>
                                <td className="py-2 px-3 text-right">
                                  {new Intl.NumberFormat("es-CO", {
                                    minimumFractionDigits: 0,
                                  }).format(precio)}
                                </td>
                                <td className="py-2 px-3 text-right">
                                  {new Intl.NumberFormat("es-CO", {
                                    minimumFractionDigits: 0,
                                  }).format(precioConDesc)}
                                </td>
                                <td className="py-2 px-3 text-center">
                                  {Number(r.unidades_disponibles ?? 0)}
                                </td>
                                <td className="py-2 px-3 text-center">
                                  <input
                                    type="checkbox"
                                    className="rounded border-gray-300 text-(--color-primary) focus:ring-(--color-primary)"
                                    checked={checked}
                                    onChange={(e) =>
                                      setAdicionalRepuestosSeleccionados((prev) => ({
                                        ...prev,
                                        [key]: e.target.checked,
                                      }))
                                    }
                                  />
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                        <tfoot>
                          <tr>
                            <th
                              colSpan={8}
                              className="py-2 px-3 text-right font-semibold text-gray-800"
                            >
                              Total:{" "}
                              {new Intl.NumberFormat("es-CO", {
                                style: "currency",
                                currency: "COP",
                                minimumFractionDigits: 0,
                              }).format(totalModalRepuestos)}
                            </th>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </div>
                )}

                {adicionalModalData.manoObra?.length > 0 && (
                  <div className="space-y-3">
                    <p className="text-sm font-medium text-gray-700">Mano de obra del adicional</p>
                    <div className="app-table-scroll">
                      <table className="w-full min-w-[640px] text-sm border border-gray-200 rounded-lg overflow-hidden">
                        <thead>
                          <tr className="bg-gray-50 border-b border-gray-200 text-center">
                            <th className="py-2 px-3 text-left">Operación</th>
                            <th className="py-2 px-3">Tiempo</th>
                            <th className="py-2 px-3">Descuento</th>
                            <th className="py-2 px-3 text-right">Precio</th>
                            <th className="py-2 px-3 text-right">Precio con descuento</th>
                            <th className="py-2 px-3">Agregar</th>
                          </tr>
                        </thead>
                        <tbody>
                          {adicionalModalData.manoObra.map((mo) => {
                            const precioBase = usarValorMenos5
                              ? Number(mo.valor_menos_5anos ?? 0)
                              : Number(mo.valor_mas_5anos ?? 0);
                            const desc = Number(mo.descuento ?? 0) / 100;
                            const precioConDesc = Math.round(precioBase * (1 - desc));
                            const key = String(mo.id ?? mo.operacion);
                            const checked = !!adicionalManoSeleccionados[key];
                            return (
                              <tr
                                key={key}
                                className="border-b border-gray-100 hover:bg-gray-50"
                              >
                                <td className="py-2 px-3">{mo.operacion}</td>
                                <td className="py-2 px-3 text-center">
                                  {Number(mo.tiempo ?? 0)}
                                </td>
                                <td className="py-2 px-3 text-center">
                                  {Number(mo.descuento ?? 0)}%
                                </td>
                                <td className="py-2 px-3 text-right">
                                  {new Intl.NumberFormat("es-CO", {
                                    minimumFractionDigits: 0,
                                  }).format(precioBase)}
                                </td>
                                <td className="py-2 px-3 text-right">
                                  {new Intl.NumberFormat("es-CO", {
                                    minimumFractionDigits: 0,
                                  }).format(precioConDesc)}
                                </td>
                                <td className="py-2 px-3 text-center">
                                  <input
                                    type="checkbox"
                                    className="rounded border-gray-300 text-(--color-primary) focus:ring-(--color-primary)"
                                    checked={checked}
                                    onChange={(e) =>
                                      setAdicionalManoSeleccionados((prev) => ({
                                        ...prev,
                                        [key]: e.target.checked,
                                      }))
                                    }
                                  />
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                        <tfoot>
                          <tr>
                            <th
                              colSpan={6}
                              className="py-2 px-3 text-right font-semibold text-gray-800"
                            >
                              Total:{" "}
                              {new Intl.NumberFormat("es-CO", {
                                style: "currency",
                                currency: "COP",
                                minimumFractionDigits: 0,
                              }).format(totalModalManoObra)}
                            </th>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row sm:justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleAgregarAdicionalSeleccionados}
                    className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-sm font-medium brand-bg brand-bg-hover text-white"
                  >
                    Agregar seleccionados
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-sm text-gray-500">No hay datos disponibles para este adicional.</p>
            )}

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setOpenAdicionalModal(false);
                  setAdicionalModalData(null);
                  setAdicionalRepuestosSeleccionados({});
                  setAdicionalManoSeleccionados({});
                }}
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-sm font-medium border border-gray-300 text-gray-700 hover:bg-gray-50"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Posible Retorno */}
      {openPosibleRetorno && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" role="dialog" aria-modal="true">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-3 sm:p-4 md:p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Agregar Posible Retorno</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Placa</label>
                <input
                  type="text"
                  readOnly
                  className="block w-full border border-gray-300 rounded-xl p-2.5 text-sm bg-gray-50"
                  value={posibleRetornoPlaca}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Bodega</label>
                <select
                  className="block w-full border border-gray-300 rounded-xl p-2.5 text-sm bg-white focus:ring-1 focus:ring-(--color-primary) focus:border-(--color-primary) outline-none"
                  value={posibleRetornoBodega}
                  onChange={(e) => setPosibleRetornoBodega(e.target.value)}
                >
                  <option value="">Seleccione bodega</option>
                  <option value="1">CODIESEL PRINCIPAL</option>
                  <option value="6">CHEVYEXPRESS BARRANCA</option>
                  <option value="7">CHEVYEXPRESS LA ROSITA</option>
                  <option value="8">CODIESEL VILLA DEL ROSARIO</option>
                  <option value="9">LAMINA Y PINTURA AUTOMOVILES-GIRON</option>
                  <option value="10">ACCESORIZACION</option>
                  <option value="11">DIESEL EXPRESS GIRON</option>
                  <option value="14">LAMINA Y PINTURA AUTOMOVILES-BOCONO</option>
                  <option value="16">BOCONO DIESEL EXPRESS</option>
                  <option value="19">DIESEL EXPRESS BARRANCA</option>
                  <option value="21">LAMINA Y PINTURA CAMIONES-GIRON</option>
                  <option value="22">LAMINA Y PINTURA CAMIONES-BOCONO</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tipo posible retorno</label>
                <select
                  className="block w-full border border-gray-300 rounded-xl p-2.5 text-sm bg-white focus:ring-1 focus:ring-(--color-primary) focus:border-(--color-primary) outline-none"
                  value={posibleRetornoTipo}
                  onChange={(e) => setPosibleRetornoTipo(e.target.value)}
                >
                  <option value="">Seleccione un tipo de retorno</option>
                  {initData?.tiposRetorno?.map((t) => (
                    <option key={t.id_tipo_retorno ?? t.id} value={String(t.id_tipo_retorno ?? t.id)}>
                      {t.tipo_retorno ?? t.nombre ?? ""}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Observación (mín. 30 caracteres)</label>
                <textarea
                  className="block w-full border border-gray-300 rounded-xl p-2.5 text-sm bg-white focus:ring-1 focus:ring-(--color-primary) focus:border-(--color-primary) outline-none min-h-[80px]"
                  value={posibleRetornoObs}
                  onChange={(e) => setPosibleRetornoObs(e.target.value)}
                  placeholder="Escriba la observación realizada por el cliente"
                />
              </div>
            </div>
            <div className="flex gap-3 mt-6 justify-end">
              <button
                type="button"
                onClick={() => setOpenPosibleRetorno(false)}
                className="px-4 py-2.5 rounded-xl text-sm font-medium border border-gray-300 text-gray-700 hover:bg-gray-50"
              >
                Cerrar
              </button>
              <button
                type="button"
                disabled={posibleRetornoSubmitting || !posibleRetornoPlaca || !posibleRetornoTipo || posibleRetornoObs.trim().length < 30 || !posibleRetornoBodega}
                onClick={async () => {
                  setPosibleRetornoSubmitting(true);
                  try {
                    await cotizadorLivianosService.crearPosibleRetorno({
                      placa: posibleRetornoPlaca,
                      tipo_retorno: Number(posibleRetornoTipo),
                      observacion: posibleRetornoObs.trim(),
                      bodega: posibleRetornoBodega === "" ? null : Number(posibleRetornoBodega),
                    });
                    showSuccess("Posible retorno creado correctamente.");
                    setOpenPosibleRetorno(false);
                  } catch (e: unknown) {
                    showError(getErrorMessage(e, "No se pudo crear el posible retorno."));
                  } finally {
                    setPosibleRetornoSubmitting(false);
                  }
                }}
                className="px-4 py-2.5 rounded-xl text-sm font-medium brand-bg brand-bg-hover text-white disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {posibleRetornoSubmitting ? "Guardando..." : "Agregar"}
              </button>
            </div>
          </div>
        </div>
      )}

      {alertaChecklist && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
          role="dialog"
          aria-modal="true"
          aria-labelledby="alerta-checklist-titulo"
        >
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-3 sm:p-4 md:p-6">
            <h3
              id="alerta-checklist-titulo"
              className="text-lg font-semibold text-gray-900 mb-3"
            >
              Advertencia
            </h3>
            <p className="text-sm text-gray-700 mb-6">{alertaChecklist.mensaje}</p>
            <div className="flex flex-wrap gap-3 justify-end">
              {alertaChecklist.tipo === "mandatorio" && (
                <button
                  type="button"
                  onClick={() => setAlertaChecklist(null)}
                  className="px-4 py-2.5 rounded-xl text-sm font-medium border border-gray-300 text-gray-700 hover:bg-gray-50"
                >
                  Cancelar
                </button>
              )}
              <button
                type="button"
                onClick={handleConfirmarAlertaChecklist}
                className="px-4 py-2.5 rounded-xl text-sm font-medium brand-bg brand-bg-hover text-white"
              >
                Ok
              </button>
            </div>
          </div>
        </div>
      )}

      {alertaCamposNumericos && (
        <AlertaCamposNumericosCotizacion
          mensaje={alertaCamposNumericos}
          onClose={() => setAlertaCamposNumericos(null)}
        />
      )}
    </div>
  );
}

