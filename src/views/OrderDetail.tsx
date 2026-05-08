import { useEffect, useState } from 'react';
import { ArrowLeft, CreditCard as Edit2, Trash2, Phone, Mail, MapPin, Calendar, Package, DollarSign } from 'lucide-react';
import { supabase, type Order, type OrderStatus } from '../lib/supabase';
import { StatusBadge } from '../components/StatusBadge';

const STATUS_FLOW: OrderStatus[] = ['pending', 'confirmed', 'in_progress', 'ready', 'delivered'];

interface Props {
  orderId: string;
  onBack: () => void;
  onEdit: () => void;
  onDeleted: () => void;
}

export function OrderDetail({ orderId, onBack, onEdit, onDeleted }: Props) {
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from('orders')
        .select('*, customers(*)')
        .eq('id', orderId)
        .maybeSingle();
      setOrder(data as Order);
      setLoading(false);
    }
    load();
  }, [orderId]);

  async function advanceStatus() {
    if (!order) return;
    const idx = STATUS_FLOW.indexOf(order.status as OrderStatus);
    if (idx === -1 || idx >= STATUS_FLOW.length - 1) return;
    const next = STATUS_FLOW[idx + 1];
    setUpdatingStatus(true);
    await supabase.from('orders').update({ status: next }).eq('id', orderId);
    setOrder(o => o ? { ...o, status: next } : o);
    setUpdatingStatus(false);
  }

  async function deleteOrder() {
    await supabase.from('orders').delete().eq('id', orderId);
    onDeleted();
  }

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-2 border-rose-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="flex-1 flex items-center justify-center text-gray-400">
        <p>Order not found.</p>
      </div>
    );
  }

  const customer = order.customers as { name?: string; email?: string; phone?: string } | null;
  const due = order.due_date ? new Date(order.due_date + 'T00:00:00') : null;
  const balance = Number(order.price) - Number(order.deposit_paid);
  const statusIdx = STATUS_FLOW.indexOf(order.status as OrderStatus);
  const canAdvance = statusIdx >= 0 && statusIdx < STATUS_FLOW.length - 1 && order.status !== 'cancelled';

  return (
    <div className="flex-1 p-8 overflow-auto">
      <button onClick={onBack} className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 mb-6 transition-colors">
        <ArrowLeft size={16} />
        Back to Orders
      </button>

      <div className="max-w-3xl">
        {/* Header */}
        <div className="flex items-start justify-between mb-6">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-2xl font-bold text-gray-900">{order.order_number}</h1>
              <StatusBadge status={order.status} />
            </div>
            <p className="text-sm text-gray-500">
              Placed {new Date(order.created_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {canAdvance && (
              <button
                onClick={advanceStatus}
                disabled={updatingStatus}
                className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-60 text-white text-sm font-medium rounded-lg transition-colors"
              >
                {updatingStatus ? 'Updating...' : `Mark as ${STATUS_FLOW[statusIdx + 1].replace('_', ' ')}`}
              </button>
            )}
            <button onClick={onEdit} className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-gray-600 border border-gray-200 rounded-lg hover:border-gray-300 transition-colors">
              <Edit2 size={14} />
              Edit
            </button>
            <button onClick={() => setConfirmDelete(true)} className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-red-600 border border-red-200 rounded-lg hover:bg-red-50 transition-colors">
              <Trash2 size={14} />
              Delete
            </button>
          </div>
        </div>

        {/* Status Progress */}
        {order.status !== 'cancelled' && (
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 mb-6">
            <div className="flex items-center gap-2">
              {STATUS_FLOW.map((s, i) => {
                const done = statusIdx >= i;
                const current = statusIdx === i;
                return (
                  <div key={s} className="flex items-center flex-1">
                    <div className={`w-full flex flex-col items-center gap-1 ${i > 0 ? '' : ''}`}>
                      {i > 0 && (
                        <div className={`absolute`} />
                      )}
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                        done ? 'bg-emerald-500 text-white' : 'bg-gray-100 text-gray-400'
                      } ${current ? 'ring-2 ring-emerald-300 ring-offset-1' : ''}`}>
                        {i + 1}
                      </div>
                      <p className={`text-xs capitalize text-center leading-tight ${done ? 'text-emerald-600 font-medium' : 'text-gray-400'}`}>
                        {s.replace('_', ' ')}
                      </p>
                    </div>
                    {i < STATUS_FLOW.length - 1 && (
                      <div className={`flex-1 h-0.5 mb-4 mx-1 ${statusIdx > i ? 'bg-emerald-400' : 'bg-gray-100'}`} />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4 mb-6">
          {/* Customer */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Customer</h3>
            {customer ? (
              <div className="space-y-2">
                <p className="font-semibold text-gray-900">{customer.name}</p>
                {customer.email && (
                  <a href={`mailto:${customer.email}`} className="flex items-center gap-2 text-sm text-gray-600 hover:text-rose-600 transition-colors">
                    <Mail size={13} className="text-gray-400" />
                    {customer.email}
                  </a>
                )}
                {customer.phone && (
                  <a href={`tel:${customer.phone}`} className="flex items-center gap-2 text-sm text-gray-600 hover:text-rose-600 transition-colors">
                    <Phone size={13} className="text-gray-400" />
                    {customer.phone}
                  </a>
                )}
              </div>
            ) : (
              <p className="text-sm text-gray-400">No customer assigned</p>
            )}
          </div>

          {/* Fulfillment */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Fulfillment</h3>
            <div className="space-y-2">
              {due && (
                <div className="flex items-center gap-2 text-sm text-gray-700">
                  <Calendar size={13} className="text-gray-400" />
                  {due.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
                </div>
              )}
              <div className="flex items-center gap-2 text-sm text-gray-700">
                <Package size={13} className="text-gray-400" />
                <span className="capitalize">{order.pickup_or_delivery}</span>
              </div>
              {order.pickup_or_delivery === 'delivery' && order.delivery_address && (
                <div className="flex items-start gap-2 text-sm text-gray-700">
                  <MapPin size={13} className="text-gray-400 mt-0.5" />
                  {order.delivery_address}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Cake */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 mb-4">
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-4">Cake Specifications</h3>

          {order.cake_photo_url && (
            <div className="mb-4 rounded-lg overflow-hidden border border-gray-200">
              <img
                src={order.cake_photo_url}
                alt="Cake reference"
                className="w-full h-64 object-cover"
              />
            </div>
          )}

          <div className="grid grid-cols-3 gap-4 mb-4">
            <div><p className="text-xs text-gray-400 mb-0.5">Flavor</p><p className="text-sm font-medium text-gray-900">{order.cake_flavor || '—'}</p></div>
            <div><p className="text-xs text-gray-400 mb-0.5">Size</p><p className="text-sm font-medium text-gray-900">{order.cake_size || '—'}</p></div>
            <div><p className="text-xs text-gray-400 mb-0.5">Servings</p><p className="text-sm font-medium text-gray-900">{order.servings || '—'}</p></div>
            <div><p className="text-xs text-gray-400 mb-0.5">Frosting</p><p className="text-sm font-medium text-gray-900">{order.frosting_type || '—'}</p></div>
            <div><p className="text-xs text-gray-400 mb-0.5">Filling</p><p className="text-sm font-medium text-gray-900">{order.filling || '—'}</p></div>
            <div><p className="text-xs text-gray-400 mb-0.5">Inscription</p><p className="text-sm font-medium text-gray-900 italic">"{order.inscription || '—'}"</p></div>
          </div>
          {order.design_notes && (
            <div className="pt-4 border-t border-gray-100">
              <p className="text-xs text-gray-400 mb-1">Design Notes</p>
              <p className="text-sm text-gray-700 leading-relaxed">{order.design_notes}</p>
            </div>
          )}
        </div>

        {/* Pricing */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 mb-4">
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-4">Pricing</h3>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Order Total</span>
              <span className="font-semibold text-gray-900">${Number(order.price).toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Deposit Paid</span>
              <span className="text-emerald-600 font-medium">-${Number(order.deposit_paid).toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm border-t border-gray-100 pt-2 mt-2">
              <span className="font-semibold text-gray-700 flex items-center gap-1.5"><DollarSign size={13} />Balance Due</span>
              <span className={`font-bold text-base ${balance > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                ${balance.toFixed(2)}
              </span>
            </div>
          </div>
        </div>

        {/* Internal Notes */}
        {order.internal_notes && (
          <div className="bg-amber-50 rounded-xl border border-amber-100 p-5">
            <h3 className="text-xs font-semibold text-amber-700 uppercase tracking-wide mb-2">Internal Notes</h3>
            <p className="text-sm text-amber-900 leading-relaxed">{order.internal_notes}</p>
          </div>
        )}
      </div>

      {/* Delete confirm modal */}
      {confirmDelete && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl p-6 max-w-sm w-full">
            <h3 className="font-bold text-gray-900 mb-2">Delete Order?</h3>
            <p className="text-sm text-gray-500 mb-6">This will permanently delete <span className="font-semibold">{order.order_number}</span>. This cannot be undone.</p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmDelete(false)} className="flex-1 px-4 py-2 text-sm font-medium text-gray-600 border border-gray-200 rounded-lg hover:border-gray-300">Cancel</button>
              <button onClick={deleteOrder} className="flex-1 px-4 py-2 text-sm font-medium text-white bg-red-500 hover:bg-red-600 rounded-lg transition-colors">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
