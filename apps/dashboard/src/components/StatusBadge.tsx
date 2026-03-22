import { cn } from '../lib/utils.js';

type Severity = 'critical' | 'warning' | 'info';

const STYLES: Record<Severity, string> = {
  critical: 'bg-red-100 text-red-700 ring-red-200',
  warning: 'bg-orange-100 text-orange-700 ring-orange-200',
  info: 'bg-green-100 text-green-700 ring-green-200',
};

const DOTS: Record<Severity, string> = {
  critical: 'bg-red-500',
  warning: 'bg-orange-500',
  info: 'bg-green-500',
};

interface StatusBadgeProps {
  severity: Severity;
  className?: string;
}

export function StatusBadge({ severity, className }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1',
        STYLES[severity],
        className,
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', DOTS[severity])} />
      {severity.toUpperCase()}
    </span>
  );
}
