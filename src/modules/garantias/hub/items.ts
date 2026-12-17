import { Filter } from 'lucide-react';
import { attachHubIcons } from '@/components/shared/hub/attach-hub-icons';
import { GARANTIAS_HUB_NAV } from './nav';

export const GARANTIAS_HUB_ITEMS = attachHubIcons(GARANTIAS_HUB_NAV, {
  'filtro-vin-campanas': Filter,
});
