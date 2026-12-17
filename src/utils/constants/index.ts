import {
  LayoutDashboard,
  User,
  Ticket,
  Settings,
  FileText,
  FileBarChart2,
  Receipt,
  Wrench,
  Package,
  Phone,
  ClipboardCheck,
  Car,
  BarChart3,
  ClipboardList,
  ShieldCheck,
  Shield,
  HardHat,
  Store,
  type LucideIcon,
} from "lucide-react";
import { nextPublicAssetSrc } from "@/config/next-base-path";
import { getVentasLoginUrl } from "@/config/public-env";

export type EmpresaId = 1 | 2 | 3 | 4;

export interface EmpresaConfig {
  id: EmpresaId;
  nombre: string;
  color: string;
  colorHover?: string;
  icono: string;
}

export const EMPRESAS: EmpresaConfig[] = [
  { id: 1, nombre: "Codiesel", color: "#f59e0b", colorHover: "#d97706", icono: "/iconos/icono-empresa-1.png?v=2" },
  { id: 2, nombre: "Dieselco", color: "#4CB8AA", colorHover: "#3da89a", icono: "/iconos/icono-empresa-2.png?v=2" },
  { id: 3, nombre: "Mitsubishi", color: "#ED0000", colorHover: "#cc0000", icono: "/iconos/icono-empresa-3.png" },
  { id: 4, nombre: "BYD", color: "#4F9EDD", colorHover: "#3d8bcc", icono: "/iconos/icono-empresa-4.png" },
];

export function empresaIconSrc(empresaId?: number | null): string | null {
  const empresa = empresaId != null ? EMPRESAS.find((item) => item.id === empresaId) : null;
  if (!empresa?.icono) return null;
  // `<img>` no antepone el basePath de Next; en prod debe ser `/postventa2/iconos/...`.
  return nextPublicAssetSrc(empresa.icono);
}

export type SidebarRoute = {
  path: string;
  name: string;
  icon: LucideIcon;
  /** Abre en pestaña nueva (app externa, p. ej. intranet ventas). */
  external?: boolean;
  /** Visible aunque no exista id_menu de posventa (legado: ítem fijo del sidebar). */
  alwaysVisible?: boolean;
  /** Perfiles que no ven el ítem (headerPrincipal.php: 7 y 45). */
  hideForPerfiles?: readonly number[];
};

/** headerPrincipal.php: oculta Intranet Ventas / Actas / Chat si perfil 7 o 45. */
export const VENTAS_SIDEBAR_HIDDEN_PERFILES = [7, 45] as const;

export const ROUTES: SidebarRoute[] = [
  {
    path: getVentasLoginUrl(),
    name: "Intranet Ventas",
    icon: Store,
    external: true,
    alwaysVisible: true,
    hideForPerfiles: VENTAS_SIDEBAR_HIDDEN_PERFILES,
  },
  { path: "/dashboard", name: "Dashboard", icon: LayoutDashboard },
  { path: "/dashboard/usuarios", name: "Usuarios", icon: User },
  { path: "/dashboard/tickets", name: "Tickets", icon: Ticket },
  { path: "/dashboard/administracion", name: "Administración", icon: Settings },
  { path: "/dashboard/nomina", name: "Nomina", icon: Receipt },
  { path: "/dashboard/cotizar", name: "Cotizar", icon: FileText },
  { path: "/dashboard/informes", name: "Informes", icon: FileBarChart2 },
  { path: "/dashboard/taller", name: "Taller", icon: Wrench },
  { path: "/dashboard/repuestos", name: "Repuestos", icon: Package },
  { path: "/dashboard/contact-center", name: "Contact Center", icon: Phone },
  { path: "/dashboard/checklist", name: "Checklist", icon: ClipboardCheck },
  { path: "/dashboard/ordenes-tot", name: "Órdenes & TOT", icon: Car },
  { path: "/dashboard/indicadores", name: "Indicadores", icon: BarChart3 },
  { path: "/dashboard/encuestas", name: "Encuestas", icon: ClipboardList },
  { path: "/dashboard/auditoria", name: "Auditoría", icon: ShieldCheck },
  { path: "/dashboard/mantenimiento", name: "Mantenimiento", icon: HardHat },
  { path: "/dashboard/garantias", name: "Garantías", icon: Shield },
];

export const MENU_ID_BY_ROUTE: Record<string, number> = {
  "/dashboard/usuarios": 1,
  "/dashboard/tickets": 9,
  "/dashboard/administracion": 11,
  "/dashboard/nomina": 3,
  "/dashboard/cotizar": 45,
  "/dashboard/informes": 5,
  "/dashboard/taller": 4,
  "/dashboard/repuestos": 47,
  "/dashboard/contact-center": 10,
  "/dashboard/checklist": 48,
  "/dashboard/ordenes-tot": 6,
  "/dashboard/indicadores": 2,
  "/dashboard/encuestas": 7,
  "/dashboard/auditoria": 49,
  "/dashboard/mantenimiento": 41,
  "/dashboard/garantias": 8,
};

/** Menú Taller (id_menu = 4) */
export const TALLER_MENU_ID = 4 as const;

/** IDs de submenú MPVI (tabla menús legacy, id_menu padre = 4 Taller) */
export const MPVI_SUBMENU_IDS = {
  admin: 151,
  tecnicos: 180,
  jefeTaller: 181,
  contact: 182,
} as const;

/** Submenú Entrada de vehículo (Taller, id_menu = 4) */
export const ENTRADA_VEHICULO_SUBMENU_ID = 55;

/** Submenú Estado taller (Taller, id_menu = 4) */
export const ESTADO_TALLER_SUBMENU_ID = 40;

/** Submenú Informe órdenes taller abiertas (Taller, id_menu = 4) */
export const INFORME_OT_ABIERTAS_SUBMENU_ID = 41;

/** Submenú Informe posibles retornos (Taller, id_menu = 4) — solo Codiesel */
export const INFORME_POSIBLES_RETORNOS_SUBMENU_ID = 115;

/** Submenú Posibles retornos gestión (Taller, id_menu = 4) — solo Codiesel */
export const POSIBLES_RETORNOS_SUBMENU_ID = 113;

/** Submenú P&G Asesores de Repuestos (Taller, id_menu = 4) */
export const PYG_ASESORES_REPUESTOS_SUBMENU_ID = 177;

/** Submenú P&G Técnicos (Taller, id_menu = 4) */
export const PYG_TECNICOS_SUBMENU_ID = 173;

/** Submenú Presupuesto (Taller, id_menu = 4) — solo Codiesel */
export const PRESUPUESTO_SUBMENU_ID = 186;

/** Submenú Ranking Técnico Trimestral (Taller, id_menu = 4) */
export const RANKING_TECNICOS_TRIMESTRAL_SUBMENU_ID = 72;

/** Empresa Codiesel */
export const CODIESEL_EMPRESA_ID = 1 as const;
export const DIESELCO_EMPRESA_ID = 2 as const;
export const MITSUBISHI_EMPRESA_ID = 3 as const;
export const BYD_EMPRESA_ID = 4 as const;

/** Menú Repuestos (id_menu = 47) — solo Codiesel */
export const REPUESTOS_MENU_ID = 47 as const;

/** Submenú Inventario Obsoletos resumen (Repuestos, id_menu = 47) */
export const INVENTARIO_OBSOLETOS_SUBMENU_ID = 128;

/** Submenú Informe Obsoletos con filtros (Repuestos, id_menu = 47) */
export const INFORME_OBSOLETOS_SUBMENU_ID = 129;

/** Submenú Órdenes de Compra repuestos (Repuestos, id_menu = 47) */
export const ORDEN_COMPRA_SUBMENU_ID = 156;

/** Submenú Entradas Varias (Repuestos, id_menu = 47) */
export const ENTRADAS_VARIAS_SUBMENU_ID = 174;

/** Submenú Gestión Entradas Varias / EV-SV (Repuestos, id_menu = 47) */
export const SOLICITUDES_EV_SUBMENU_ID = 175;

/** Submenú Informe Solicitudes EV y SV (Repuestos, id_menu = 47) */
export const INFORME_EV_SV_SUBMENU_ID = 176;

/** Menú Contact Center (id_menu = 10) — solo Codiesel */
export const CONTACT_CENTER_MENU_ID = 10 as const;

/** Submenú Distribución (Contact Center, id_menu = 10) */
export const DISTRIBUCION_CC_SUBMENU_ID = 38;

/** Submenú Distribución Agentes (Contact Center, id_menu = 10) */
export const DISTRIBUCION_AGENTE_CC_SUBMENU_ID = 39;

/** Submenú Auditoría (Contact Center, id_menu = 10) */
export const AUDITORIA_CC_SUBMENU_ID = 98;

/** Submenú Admin LEADS (Contact Center, id_menu = 10) */
export const AGENDAMIENTO_LEADS_SUBMENU_ID = 157;

/** Submenú Bases de datos (Contact Center, id_menu = 10) */
export const INFORME_BASE_DATOS_CC_SUBMENU_ID = 188;

/** Menú Checklist (id_menu = 48) */
export const CHECKLIST_MENU_ID = 48 as const;

/** Submenús Checklist (id_menu = 48) */
export const CHECKLIST_MOTOCICLETAS_SUBMENU_ID = 140;
export const CHECKLIST_VEHICULO_SUBMENU_ID = 141;
export const CHECKLIST_ALINEADORES_SUBMENU_ID = 145;
export const CHECKLIST_ELEVADORES_SUBMENU_ID = 146;
export const CHECKLIST_HIDRAULICOS_SUBMENU_ID = 147;
export const CHECKLIST_TRABAJO_CALIENTE_SUBMENU_ID = 148;
export const CHECKLIST_PORTICO_SUBMENU_ID = 149;
export const CHECKLIST_TIJERA_SUBMENU_ID = 150;
export const CHECKLIST_CABINA_PINTURA_SUBMENU_ID = 158;

/** Menú Órdenes & TOT Taller (id_menu = 6) — solo Codiesel */
export const ORDENES_TOT_MENU_ID = 6 as const;

/** Submenús Órdenes & TOT (id_menu = 6) */
export const DAR_SALIDA_VEHICULOS_SUBMENU_ID = 11;
export const BUSCAR_ORDENES_SUBMENU_ID = 12;
export const DAR_SALIDA_TOT_SUBMENU_ID = 16;
export const INGRESO_REPUESTOS_SUBMENU_ID = 17;
/** Dar salida Órdenes (orden general) — postv_submenu.id_submenu = 20 */
export const DAR_SALIDA_ORDEN_GENERAL_SUBMENU_ID = 20;

/** Menú Indicadores (id_menu = 2) — solo Codiesel / Chevrolet */
export const INDICADORES_MENU_ID = 2 as const;

/** Submenú Presupuesto POSVENTA (Indicadores, id_menu = 2) */
export const PRESUPUESTO_POSVENTA_SUBMENU_ID = 2;

/** Menú Encuestas (id_menu = 7) — solo Codiesel */
export const ENCUESTAS_MENU_ID = 7 as const;

/** Submenús Encuestas (id_menu = 7) */
export const SATISFACCION_SUBMENU_ID = 21;
export const NPS_COLMOTORES_SUBMENU_ID = 23;
export const NPS_TECNICOS_INGRESO_SUBMENU_ID = 26;
export const SATISFACCION_QR_SUBMENU_ID = 120;

/** Menú Auditoría (id_menu = 49) — solo Codiesel */
export const AUDITORIA_MENU_ID = 49 as const;

/** Submenús Auditoría (id_menu = 49) */
export const RANKING_NPS_TECNICOS_SUBMENU_ID = 159;
export const CONTROL_ORDENES_DIARIAS_SUBMENU_ID = 160;
export const RETORNOS_POR_SEDE_SUBMENU_ID = 161;
export const PQR_AUDITORIA_SUBMENU_ID = 162;
export const NPS_FABRICA_SUBMENU_ID = 164;
export const ORDENES_MTTO_PREVENTIVO_SUBMENU_ID = 167;
export const FACTURACION_TALLER_SUBMENU_ID = 169;
export const FACTURACION_TECNICO_SUBMENU_ID = 170;
export const ORDENES_TECNICOS_SUBMENU_ID = 171;
export const ENTREGAS_AUDITORIA_SUBMENU_ID = 194;

/** Menú Cotizar (id_menu = 45) */
export const COTIZAR_MENU_ID = 45 as const;

/** Submenús Cotizar (id_menu = 45) */
export const COTIZAR_LIVIANOS_SUBMENU_ID = 90;
export const INFORME_COTIZACIONES_SUBMENU_ID = 91;
export const REPUESTOS_NO_DISPONIBLES_SUBMENU_ID = 95;
export const COTIZAR_CONTROL_SUBMENU_ID = 101;
export const EJECUCION_COTIZADO_VS_FACTURADO_SUBMENU_ID = 110;
export const ADICIONALES_LIVIANOS_SUBMENU_ID = 118;
export const EDITAR_REPUESTO_MANO_OBRA_SUBMENU_ID = 196;

/** Menú Nómina (id_menu = 3) — solo Codiesel */
export const NOMINA_MENU_ID = 3 as const;

/** Submenús Nómina (id_menu = 3) */
export const COMISIONES_ASESORES_REPUESTOS_SUBMENU_ID = 32;
export const COMISIONES_LAMINA_PINTURA_SUBMENU_ID = 42;
export const COMISIONES_TECNICOS_SUBMENU_ID = 77;
export const COMISIONES_JEFES_SUBMENU_ID = 78;
export const NOMINA_DIRECTOR_FLOTAS_SUBMENU_ID = 122;
export const RELACION_MARGEN_MATERIALES_COLORISTA_SUBMENU_ID = 185;
/** Submenú Nomina Accesorios (`nomina/nomina_accesorios_principal`) */
export const NOMINA_ACCESORIOS_SUBMENU_ID = 197;

/** Menú Mantenimiento (id_menu = 41) — solo Codiesel */
export const MANTENIMIENTO_MENU_ID = 41 as const;

/** Submenús Mantenimiento (id_menu = 41) */
export const EQUIPOS_MANTENIMIENTO_SUBMENU_ID = 53;
export const MTTO_CORRECTIVO_SUBMENU_ID = 80;
export const MTTO_PREVENTIVO_SUBMENU_ID = 82;
export const INFORME_CORRECTIVO_SUBMENU_ID = 96;
export const INFORME_PREVENTIVO_SUBMENU_ID = 97;

/** Menú Informes (id_menu = 5) — multiempresa */
export const INFORMES_MENU_ID = 5 as const;
export const INFORMES_GESTION_HUMANA_SUBMENU_ID = 135 as const;
export const INFORMES_CONTACT_CENTER_SUBMENU_ID = 136 as const;
export const INFORMES_POSTVENTA_SUBMENU_ID = 137 as const;

/** Submenú Informes QR taller (Informes, id_menu = 5) — solo Codiesel */
export const INFORME_QR_TALLER_SUBMENU_ID = 74;

/** Menú Garantías (id_menu = 8). El perfil Garantías es el 11. */
export const GARANTIAS_MENU_ID = 8 as const;

/** Submenú Filtro vin campañas (Garantías, id_menu = 8). Perfiles 11 y 20. */
export const FILTRO_VIN_CAMPANAS_SUBMENU_ID = 198;

/** Menú Administración (id_menu = 11) — multiempresa */
export const ADMINISTRACION_MENU_ID = 11 as const;

/** Submenús Administración (id_menu = 11) */
export const AJUSTES_VALORES_CONTABLES_SUBMENU_ID = 178;
export const CONTROL_VEHICULOS_SUBMENU_ID = 190;
export const EVALUACION_DESEMPENO_SUBMENU_ID = 153;
export const FORMATO_DESEMPENO_EMPLEADO_SUBMENU_ID = 152;
export const FORMATO_ORDEN_SALIDA_SUBMENU_ID = 154;
export const FORMATOS_NOMINA_SUBMENU_ID = 184;
export const GESTION_COMPRAS_SUBMENU_ID = 79;
export const INASISTENCIA_SUBMENU_ID = 126;
export const INFORME_AUSENTISMO_SUBMENU_ID = 45;
export const INFORME_SOSTENIBILIDAD_SUBMENU_ID = 189;
export const INFORME_TIEMPO_SUPLEMENTARIO_SUBMENU_ID = 57;
export const LISTA_AUSENTISMO_SUBMENU_ID = 62;
export const LISTA_HORAS_EXTRAS_SUBMENU_ID = 61;
export const NUEVO_AUSENTISMO_SUBMENU_ID = 44;
export const SOLICITUD_TIEMPO_SUPLEMENTARIO_SUBMENU_ID = 56;
export const TALLAS_DOTACION_SUBMENU_ID = 155;
export const REGLAMENTO_INTERNO_SUBMENU_ID = 172;

// Colores para tarjetas del Dashboard (opcional)
export const DASHBOARD_CARD_COLORS = {
  users: 'bg-indigo-500',
  transactions: 'bg-green-500',
  tickets: 'bg-yellow-500',
};

// Mensajes globales (pueden usarse para alerts, modals, tooltips)
export const MESSAGES = {
  errorFetch: 'Ocurrió un error al cargar los datos. Intenta nuevamente.',
  successAction: 'La acción se completó correctamente.',
};

// Formatos de fecha y moneda
export const FORMAT = {
  currency: (amount: number) => `$${amount.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`,
};
