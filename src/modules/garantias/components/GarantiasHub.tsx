'use client';

import { SubmodulosHub } from '@/components/shared/hub/SubmodulosHub';
import { GARANTIAS_COPY } from '@/modules/garantias/constants';
import { GARANTIAS_HUB_ITEMS } from '@/modules/garantias/hub/items';

export function GarantiasHub() {
  return (
    <SubmodulosHub
      title={GARANTIAS_COPY.hub.title}
      description={GARANTIAS_COPY.hub.description}
      items={GARANTIAS_HUB_ITEMS}
      variant="border"
      titleClassName="app-title-xl brand-text"
      filter={{ permission: 'submenu' }}
      emptyWhenFiltered
    />
  );
}
