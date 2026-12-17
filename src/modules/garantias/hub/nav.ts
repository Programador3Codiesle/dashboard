import type { HubNavItem } from '@/components/shared/hub/types';
import { FILTRO_VIN_CAMPANAS_SUBMENU_ID } from '@/utils/constants';

export const GARANTIAS_HUB_NAV: HubNavItem[] = [
  {
    id: 'filtro-vin-campanas',
    nombre: 'Filtro vin campañas',
    descripcion: 'Filtro vin campañas',
    ruta: '/dashboard/garantias/filtro-vin-campanas',
    submenuId: FILTRO_VIN_CAMPANAS_SUBMENU_ID,
  },
];
