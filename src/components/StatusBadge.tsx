import type { OrderStatus } from '../lib/supabase';

const config: Record<OrderStatus, { label: string; classes: string }> = {
  pending:     { label: 'Pending',     classes: 'bg-amber-100 text-amber-800 border-amber-200' },
  confirmed:   { label: 'Confirmed',   classes: 'bg-blue-100 text-blue-800 border-blue-200' },
  in_progress: { label: 'In Progress', classes: 'bg-orange-100 text-orange-800 border-orange-200' },
  ready:       { label: 'Ready',       classes: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  delivered:   { label: 'Delivered',   classes: 'bg-gray-100 text-gray-600 border-gray-200' },
  cancelled:   { label: 'Cancelled',   classes: 'bg-red-100 text-red-700 border-red-200' },
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  const { label, classes } = config[status] ?? config.pending;
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${classes}`}>
      {label}
    </span>
  );
}
