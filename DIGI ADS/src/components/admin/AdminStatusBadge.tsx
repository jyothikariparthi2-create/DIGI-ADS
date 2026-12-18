import { Badge } from '@/components/ui/Badge';
import { cn } from '@/utils/cn';
import type { PublicationStatus } from '@/types';

interface AdminStatusBadgeProps {
  status: PublicationStatus;
  className?: string;
}

const statusConfig: Record<PublicationStatus, { label: string; variant: 'success' | 'warning' | 'outline' | 'default' }> = {
  published: { label: 'Published', variant: 'success' },
  draft: { label: 'Draft', variant: 'warning' },
  expired: { label: 'Expired', variant: 'outline' },
  archived: { label: 'Archived', variant: 'default' },
};

export function AdminStatusBadge({ status, className }: AdminStatusBadgeProps) {
  const config = statusConfig[status];
  return (
    <Badge variant={config.variant} className={cn('text-xs', className)}>
      {config.label}
    </Badge>
  );
}
