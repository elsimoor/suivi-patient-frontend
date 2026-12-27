import { STATUS_META, type FollowUpStatus } from '@/lib/types';
import { cn } from '@/lib/utils';

interface StatusBadgeProps {
  status: FollowUpStatus;
  className?: string;
  showDot?: boolean;
}

export function StatusBadge({ status, className, showDot = true }: StatusBadgeProps) {
  const meta = STATUS_META[status] ?? STATUS_META.pending;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
        meta.badgeClass,
        className,
      )}
    >
      {showDot && <span className={cn('h-1.5 w-1.5 rounded-full', meta.dotClass)} />}
      {meta.label}
    </span>
  );
}
