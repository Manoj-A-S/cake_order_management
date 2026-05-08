import { useEffect, useState } from 'react';
import { ShoppingBag, Clock, CheckCircle, TrendingUp, AlertCircle, Cake } from 'lucide-react';
import { supabase, type Order } from '../lib/supabase';
import { StatusBadge } from '../components/StatusBadge';

interface Stats {
  total: number;
  pending: number;
  inProgress: number;
  ready: number;
  revenue: number;
  outstanding: number;
}

interface Props {
  onViewOrder: (id: string) => void;
  onNavigateOrders: () => void;
}

export function Dashboard({ onViewOrder, onNavigateOrders }: Props) {
  const [stats, setStats] = useState<Stats>({ total: 0, pending: 0, inProgress: 0, ready: 0, revenue: 0, outstanding: 0 });
  const [upcoming, setUpcoming] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const { data: orders } = await supabase
        .from('orders')
        .select('*, customers(name, email, phone)')
        .order('due_date', { ascending: true });

      if (!orders) return;

      const active = orders.filter(o => o.status !== 'cancelled' && o.status !== 'delivered');
      setStats({
        total: orders.length,
        pending: orders.filter(o => o.status === 'pending').length,
        inProgress: orders.filter(o => o.status === 'in_progress').length,
        ready: orders.filter(o => o.status === 'ready').length,
        revenue: orders.filter(o => o.status === 'delivered').reduce((s, o) => s + Number(o.price), 0),
        outstanding: active.reduce((s, o) => s + (Number(o.price) - Number(o.deposit_paid)), 0),
      });

      const today = new Date();
      const soon = orders.filter(o => {
        if (!o.due_date || o.status === 'delivered' || o.status === 'cancelled') return false;
        const due = new Date(o.due_date);
        const diff = (due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24);
        return diff >= 0 && diff <= 7;
      });
      setUpcoming(soon.slice(0, 5));
      setLoading(false);
    }
    load();
  }, []);

  const statCards = [
    { label: 'Total Orders',  value: stats.total,       icon: ShoppingBag, color: 'bg-blue-50 text-blue-600',    iconBg: 'bg-blue-100' },
    { label: 'Pending',       value: stats.pending,     icon: Clock,       color: 'bg-amber-50 text-amber-600',  iconBg: 'bg-amber-100' },
    { label: 'In Progress',   value: stats.inProgress,  icon: Cake,        color: 'bg-orange-50 text-orange-600', iconBg: 'bg-orange-100' },
    { label: 'Ready',         value: stats.ready,       icon: CheckCircle, color: 'bg-emerald-50 text-emerald-600', iconBg: 'bg-emerald-100' },
  ];

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-2 border-rose-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="flex-1 p-8 overflow-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-sm text-gray-500 mt-1">Overview of your bakery orders</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
        {statCards.map(({ label, value, icon: Icon, iconBg }) => (
          <div key={label} className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">{label}</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">{value}</p>
              </div>
              <div className={`w-10 h-10 rounded-lg ${iconBg} flex items-center justify-center`}>
                <Icon size={18} className="text-gray-600" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Revenue row */}
      <div className="grid grid-cols-2 gap-4 mb-8">
        <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
          <div className="flex items-center gap-3 mb-1">
            <div className="w-8 h-8 rounded-lg bg-green-100 flex items-center justify-center">
              <TrendingUp size={16} className="text-green-600" />
            </div>
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Total Revenue</p>
          </div>
          <p className="text-2xl font-bold text-gray-900">${stats.revenue.toLocaleString('en-US', { minimumFractionDigits: 2 })}</p>
          <p className="text-xs text-gray-400 mt-1">From delivered orders</p>
        </div>
        <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
          <div className="flex items-center gap-3 mb-1">
            <div className="w-8 h-8 rounded-lg bg-rose-100 flex items-center justify-center">
              <AlertCircle size={16} className="text-rose-600" />
            </div>
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Outstanding Balance</p>
          </div>
          <p className="text-2xl font-bold text-gray-900">${stats.outstanding.toLocaleString('en-US', { minimumFractionDigits: 2 })}</p>
          <p className="text-xs text-gray-400 mt-1">Remaining from active orders</p>
        </div>
      </div>

      {/* Upcoming */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <h2 className="font-semibold text-gray-900">Due This Week</h2>
          <button
            onClick={onNavigateOrders}
            className="text-xs text-rose-600 hover:text-rose-700 font-medium"
          >
            View all
          </button>
        </div>
        {upcoming.length === 0 ? (
          <div className="px-6 py-10 text-center text-gray-400 text-sm">No orders due in the next 7 days</div>
        ) : (
          <div className="divide-y divide-gray-50">
            {upcoming.map(order => {
              const due = order.due_date ? new Date(order.due_date) : null;
              const today = new Date();
              const diffDays = due ? Math.round((due.getTime() - today.getTime()) / (1000*60*60*24)) : null;
              return (
                <div
                  key={order.id}
                  onClick={() => onViewOrder(order.id)}
                  className="px-6 py-4 flex items-center justify-between hover:bg-gray-50 cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-rose-50 flex items-center justify-center flex-shrink-0">
                      <Cake size={16} className="text-rose-400" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {order.order_number}
                        <span className="text-gray-400 font-normal"> — {(order.customers as { name?: string })?.name ?? 'Unknown'}</span>
                      </p>
                      <p className="text-xs text-gray-500">{order.cake_flavor} · {order.cake_size}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 flex-shrink-0">
                    <StatusBadge status={order.status} />
                    <span className={`text-xs font-medium ${diffDays === 0 ? 'text-red-600' : diffDays === 1 ? 'text-orange-600' : 'text-gray-500'}`}>
                      {diffDays === 0 ? 'Today' : diffDays === 1 ? 'Tomorrow' : `In ${diffDays} days`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
