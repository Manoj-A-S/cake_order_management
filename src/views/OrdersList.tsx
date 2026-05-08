import { useEffect, useState } from 'react';
import { Search, Plus, Filter, Cake, ArrowUpDown } from 'lucide-react';
import { supabase, type Order, type OrderStatus } from '../lib/supabase';
import { StatusBadge } from '../components/StatusBadge';

const STATUS_FILTERS: { value: 'all' | OrderStatus; label: string }[] = [
  { value: 'all',         label: 'All' },
  { value: 'pending',     label: 'Pending' },
  { value: 'confirmed',   label: 'Confirmed' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'ready',       label: 'Ready' },
  { value: 'delivered',   label: 'Delivered' },
  { value: 'cancelled',   label: 'Cancelled' },
];

interface Props {
  onViewOrder: (id: string) => void;
  onNewOrder: () => void;
  refreshKey: number;
}

export function OrdersList({ onViewOrder, onNewOrder, refreshKey }: Props) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [sortDesc, setSortDesc] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const { data } = await supabase
        .from('orders')
        .select('*, customers(name, email, phone)')
        .order('due_date', { ascending: !sortDesc });
      setOrders((data as Order[]) ?? []);
      setLoading(false);
    }
    load();
  }, [refreshKey, sortDesc]);

  const filtered = orders.filter(o => {
    if (statusFilter !== 'all' && o.status !== statusFilter) return false;
    if (!search) return true;
    const q = search.toLowerCase();
    const customer = (o.customers as { name?: string })?.name?.toLowerCase() ?? '';
    return (
      o.order_number.toLowerCase().includes(q) ||
      o.cake_flavor.toLowerCase().includes(q) ||
      customer.includes(q)
    );
  });

  return (
    <div className="flex-1 p-8 overflow-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Orders</h1>
          <p className="text-sm text-gray-500 mt-1">{filtered.length} order{filtered.length !== 1 ? 's' : ''}</p>
        </div>
        <button
          onClick={onNewOrder}
          className="flex items-center gap-2 px-4 py-2.5 bg-rose-500 hover:bg-rose-600 text-white text-sm font-medium rounded-lg transition-colors shadow-sm"
        >
          <Plus size={16} />
          New Order
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1 max-w-xs">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search orders..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-rose-300 focus:border-rose-400"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter size={14} className="text-gray-400" />
          <div className="flex gap-1 flex-wrap">
            {STATUS_FILTERS.map(f => (
              <button
                key={f.value}
                onClick={() => setStatusFilter(f.value)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                  statusFilter === f.value
                    ? 'bg-rose-500 text-white'
                    : 'bg-white border border-gray-200 text-gray-600 hover:border-gray-300'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
        <button
          onClick={() => setSortDesc(d => !d)}
          className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-gray-600 border border-gray-200 rounded-lg bg-white hover:border-gray-300 transition-colors"
        >
          <ArrowUpDown size={13} />
          {sortDesc ? 'Due: Latest' : 'Due: Earliest'}
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin w-7 h-7 border-2 border-rose-500 border-t-transparent rounded-full" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-gray-400">
            <Cake size={36} className="mb-3 opacity-30" />
            <p className="text-sm">No orders found</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="px-5 py-3.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Order</th>
                <th className="px-5 py-3.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Customer</th>
                <th className="px-5 py-3.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Cake</th>
                <th className="px-5 py-3.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Due Date</th>
                <th className="px-5 py-3.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Status</th>
                <th className="px-5 py-3.5 text-right text-xs font-semibold text-gray-500 uppercase tracking-wide">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.map(order => {
                const customer = order.customers as { name?: string; email?: string } | null;
                const due = order.due_date ? new Date(order.due_date + 'T00:00:00') : null;
                const today = new Date(); today.setHours(0,0,0,0);
                const overdue = due && due < today && order.status !== 'delivered' && order.status !== 'cancelled';
                return (
                  <tr
                    key={order.id}
                    onClick={() => onViewOrder(order.id)}
                    className="hover:bg-rose-50/40 cursor-pointer transition-colors"
                  >
                    <td className="px-5 py-3.5">
                      <span className="font-semibold text-gray-900">{order.order_number}</span>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-gray-900">{customer?.name ?? '—'}</p>
                      <p className="text-xs text-gray-400">{customer?.email ?? ''}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="text-gray-900">{order.cake_flavor}</p>
                      <p className="text-xs text-gray-400">{order.cake_size} · {order.frosting_type}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      {due ? (
                        <span className={`font-medium ${overdue ? 'text-red-600' : 'text-gray-700'}`}>
                          {due.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                          {overdue && <span className="ml-1 text-xs">(Overdue)</span>}
                        </span>
                      ) : '—'}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={order.status} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <p className="font-semibold text-gray-900">${Number(order.price).toFixed(2)}</p>
                      {Number(order.deposit_paid) > 0 && (
                        <p className="text-xs text-gray-400">${Number(order.deposit_paid).toFixed(2)} paid</p>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
