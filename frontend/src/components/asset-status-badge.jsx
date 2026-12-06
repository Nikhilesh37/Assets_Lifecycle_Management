import { Badge } from '@/components/ui/badge';
import { assetStatuses } from '@/utils/assets';
import { cn } from '@/utils/cn';

export function AssetStatusBadge({ status }) {
  const appearance = Object.hasOwn(assetStatuses, status) ? assetStatuses[status] : null;

  return (
    <Badge className={appearance?.badge}>
      <span className={cn('size-1.5 rounded-full', appearance?.dot ?? 'bg-retired')} aria-hidden="true" />
      {appearance?.label ?? status}
    </Badge>
  );
}
