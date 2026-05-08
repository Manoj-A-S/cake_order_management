import { useEffect, useState } from 'react';
import { ArrowLeft, Save, Loader2, Upload, X } from 'lucide-react';
import { supabase, type Order, type OrderStatus, type Customer } from '../lib/supabase';

const FLAVORS = ['Vanilla Bean', 'Chocolate Fudge', 'Red Velvet', 'Lemon Zest', 'Carrot Cake', 'Strawberry', 'Marble', 'Funfetti', 'Other'];
const SIZES = ['4"', '6"', '8"', '10"', '12"', '2-tier', '3-tier', 'Sheet (quarter)', 'Sheet (half)', 'Sheet (full)'];
const FROSTINGS = ['Buttercream', 'Swiss Meringue', 'Italian Meringue', 'Fondant', 'Ganache', 'Cream Cheese', 'Whipped Cream', 'Naked'];
const STATUSES: { value: OrderStatus; label: string }[] = [
  { value: 'pending',     label: 'Pending' },
  { value: 'confirmed',   label: 'Confirmed' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'ready',       label: 'Ready' },
  { value: 'delivered',   label: 'Delivered' },
  { value: 'cancelled',   label: 'Cancelled' },
];

interface Props {
  orderId: string | null;
  onBack: () => void;
  onSaved: () => void;
}

type FormData = {
  customer_id: string;
  status: OrderStatus;
  cake_flavor: string;
  cake_size: string;
  frosting_type: string;
  filling: string;
  design_notes: string;
  inscription: string;
  servings: string;
  price: string;
  deposit_paid: string;
  due_date: string;
  pickup_or_delivery: 'pickup' | 'delivery';
  delivery_address: string;
  internal_notes: string;
  cake_photo_url: string;
  // new customer fields
  customer_name: string;
  customer_email: string;
  customer_phone: string;
};

const defaultForm: FormData = {
  customer_id: '',
  status: 'pending',
  cake_flavor: '',
  cake_size: '',
  frosting_type: '',
  filling: '',
  design_notes: '',
  inscription: '',
  servings: '',
  price: '',
  deposit_paid: '',
  due_date: '',
  pickup_or_delivery: 'pickup',
  delivery_address: '',
  internal_notes: '',
  cake_photo_url: '',
  customer_name: '',
  customer_email: '',
  customer_phone: '',
};

export function OrderForm({ orderId, onBack, onSaved }: Props) {
  const [form, setForm] = useState<FormData>(defaultForm);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customerMode, setCustomerMode] = useState<'existing' | 'new'>('existing');
  const [loading, setLoading] = useState(!!orderId);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>({});

  useEffect(() => {
    async function load() {
      const { data: custs } = await supabase.from('customers').select('*').order('name');
      setCustomers(custs ?? []);

      if (orderId) {
        const { data } = await supabase
          .from('orders')
          .select('*, customers(*)')
          .eq('id', orderId)
          .maybeSingle();

        if (data) {
          const o = data as Order;
          setForm({
            customer_id: o.customer_id ?? '',
            status: o.status,
            cake_flavor: o.cake_flavor,
            cake_size: o.cake_size,
            frosting_type: o.frosting_type,
            filling: o.filling,
            design_notes: o.design_notes,
            inscription: o.inscription,
            servings: String(o.servings),
            price: String(o.price),
            deposit_paid: String(o.deposit_paid),
            due_date: o.due_date ?? '',
            pickup_or_delivery: o.pickup_or_delivery,
            delivery_address: o.delivery_address,
            internal_notes: o.internal_notes,
            cake_photo_url: o.cake_photo_url,
            customer_name: '',
            customer_email: '',
            customer_phone: '',
          });
        }
        setLoading(false);
      }
    }
    load();
  }, [orderId]);

  function set(field: keyof FormData, value: string) {
    setForm(f => ({ ...f, [field]: value }));
    setErrors(e => ({ ...e, [field]: undefined }));
  }

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    const filename = `${Date.now()}-${Math.random().toString(36).slice(2)}-${file.name}`;

    const { error: uploadError, data } = await supabase.storage
      .from('cake-photos')
      .upload(filename, file, { cacheControl: '3600', upsert: false });

    if (uploadError) {
      setErrors(e => ({ ...e, cake_photo_url: 'Upload failed' }));
      setUploading(false);
      return;
    }

    const { data: publicUrl } = supabase.storage.from('cake-photos').getPublicUrl(filename);
    set('cake_photo_url', publicUrl.publicUrl);
    setUploading(false);
  }

  function validate(): boolean {
    const e: Partial<Record<keyof FormData, string>> = {};
    if (customerMode === 'existing' && !form.customer_id) e.customer_id = 'Select a customer';
    if (customerMode === 'new' && !form.customer_name.trim()) e.customer_name = 'Required';
    if (customerMode === 'new' && !form.customer_email.trim()) e.customer_email = 'Required';
    if (!form.cake_flavor) e.cake_flavor = 'Required';
    if (!form.cake_size) e.cake_size = 'Required';
    if (!form.frosting_type) e.frosting_type = 'Required';
    if (!form.price || isNaN(Number(form.price))) e.price = 'Valid price required';
    if (!form.due_date) e.due_date = 'Required';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);

    let customerId = form.customer_id;

    if (customerMode === 'new') {
      const { data: newCust, error } = await supabase
        .from('customers')
        .insert({ name: form.customer_name, email: form.customer_email, phone: form.customer_phone })
        .select()
        .single();
      if (error || !newCust) {
        setSaving(false);
        setErrors({ customer_email: 'Email may already exist' });
        return;
      }
      customerId = newCust.id;
    }

    const payload = {
      customer_id: customerId || null,
      status: form.status,
      cake_flavor: form.cake_flavor,
      cake_size: form.cake_size,
      frosting_type: form.frosting_type,
      filling: form.filling,
      design_notes: form.design_notes,
      inscription: form.inscription,
      servings: parseInt(form.servings) || 0,
      price: parseFloat(form.price) || 0,
      deposit_paid: parseFloat(form.deposit_paid) || 0,
      due_date: form.due_date || null,
      pickup_or_delivery: form.pickup_or_delivery,
      delivery_address: form.delivery_address,
      internal_notes: form.internal_notes,
      cake_photo_url: form.cake_photo_url,
    };

    if (orderId) {
      await supabase.from('orders').update(payload).eq('id', orderId);
    } else {
      await supabase.from('orders').insert(payload);
    }

    setSaving(false);
    onSaved();
  }

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-2 border-rose-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  const Field = ({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) => (
    <div>
      <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1.5">{label}</label>
      {children}
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );

  const inputCls = (err?: string) =>
    `w-full px-3 py-2 text-sm border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-rose-300 focus:border-rose-400 ${err ? 'border-red-400' : 'border-gray-200'}`;

  return (
    <div className="flex-1 p-8 overflow-auto">
      <button onClick={onBack} className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 mb-6 transition-colors">
        <ArrowLeft size={16} />
        Back
      </button>

      <div className="max-w-3xl">
        <h1 className="text-2xl font-bold text-gray-900 mb-1">{orderId ? 'Edit Order' : 'New Order'}</h1>
        <p className="text-sm text-gray-500 mb-8">{orderId ? 'Update order details' : 'Create a new cake order'}</p>

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Customer */}
          <section className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
            <h2 className="font-semibold text-gray-900 mb-4">Customer</h2>
            {!orderId && (
              <div className="flex gap-2 mb-4">
                {(['existing', 'new'] as const).map(m => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setCustomerMode(m)}
                    className={`px-4 py-1.5 text-sm font-medium rounded-lg transition-colors ${customerMode === m ? 'bg-rose-500 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
                  >
                    {m === 'existing' ? 'Existing Customer' : 'New Customer'}
                  </button>
                ))}
              </div>
            )}
            {customerMode === 'existing' || orderId ? (
              <Field label="Customer" error={errors.customer_id}>
                <select
                  value={form.customer_id}
                  onChange={e => set('customer_id', e.target.value)}
                  className={inputCls(errors.customer_id)}
                >
                  <option value="">Select customer...</option>
                  {customers.map(c => (
                    <option key={c.id} value={c.id}>{c.name} — {c.email}</option>
                  ))}
                </select>
              </Field>
            ) : (
              <div className="grid grid-cols-3 gap-4">
                <Field label="Name" error={errors.customer_name}>
                  <input type="text" value={form.customer_name} onChange={e => set('customer_name', e.target.value)} className={inputCls(errors.customer_name)} placeholder="Jane Smith" />
                </Field>
                <Field label="Email" error={errors.customer_email}>
                  <input type="email" value={form.customer_email} onChange={e => set('customer_email', e.target.value)} className={inputCls(errors.customer_email)} placeholder="jane@email.com" />
                </Field>
                <Field label="Phone" error={errors.customer_phone}>
                  <input type="tel" value={form.customer_phone} onChange={e => set('customer_phone', e.target.value)} className={inputCls()} placeholder="(555) 000-0000" />
                </Field>
              </div>
            )}
          </section>

          {/* Cake Details */}
          <section className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
            <h2 className="font-semibold text-gray-900 mb-4">Cake Details</h2>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Flavor" error={errors.cake_flavor}>
                <select value={form.cake_flavor} onChange={e => set('cake_flavor', e.target.value)} className={inputCls(errors.cake_flavor)}>
                  <option value="">Select flavor...</option>
                  {FLAVORS.map(f => <option key={f} value={f}>{f}</option>)}
                </select>
              </Field>
              <Field label="Size" error={errors.cake_size}>
                <select value={form.cake_size} onChange={e => set('cake_size', e.target.value)} className={inputCls(errors.cake_size)}>
                  <option value="">Select size...</option>
                  {SIZES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </Field>
              <Field label="Frosting" error={errors.frosting_type}>
                <select value={form.frosting_type} onChange={e => set('frosting_type', e.target.value)} className={inputCls(errors.frosting_type)}>
                  <option value="">Select frosting...</option>
                  {FROSTINGS.map(f => <option key={f} value={f}>{f}</option>)}
                </select>
              </Field>
              <Field label="Filling">
                <input type="text" value={form.filling} onChange={e => set('filling', e.target.value)} className={inputCls()} placeholder="e.g. Raspberry Jam" />
              </Field>
              <Field label="Servings">
                <input type="number" min="1" value={form.servings} onChange={e => set('servings', e.target.value)} className={inputCls()} placeholder="16" />
              </Field>
              <Field label="Inscription">
                <input type="text" value={form.inscription} onChange={e => set('inscription', e.target.value)} className={inputCls()} placeholder="e.g. Happy Birthday!" />
              </Field>
            </div>
            <div className="mt-4">
              <Field label="Design Notes">
                <textarea value={form.design_notes} onChange={e => set('design_notes', e.target.value)} rows={3} className={`${inputCls()} resize-none`} placeholder="Describe the design, colors, decorations..." />
              </Field>
            </div>

            {/* Photo Upload */}
            <div className="mt-4">
              <Field label="Cake Reference Photo" error={errors.cake_photo_url}>
                <div className="space-y-3">
                  {form.cake_photo_url ? (
                    <div className="relative rounded-lg overflow-hidden border border-gray-200 bg-gray-50">
                      <img
                        src={form.cake_photo_url}
                        alt="Cake reference"
                        className="w-full h-48 object-cover"
                        onError={() => set('cake_photo_url', '')}
                      />
                      <button
                        type="button"
                        onClick={() => set('cake_photo_url', '')}
                        className="absolute top-2 right-2 p-1.5 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors"
                        title="Remove photo"
                      >
                        <X size={14} />
                      </button>
                      <label className="absolute bottom-2 left-2 px-2 py-1 bg-gray-900/70 hover:bg-gray-900 text-white text-xs rounded cursor-pointer transition-colors">
                        Change
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handlePhotoUpload}
                          disabled={uploading}
                          className="hidden"
                        />
                      </label>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center px-6 py-8 border-2 border-dashed border-gray-200 rounded-lg hover:border-rose-300 hover:bg-rose-50 transition-colors cursor-pointer">
                      <Upload size={24} className="text-gray-400 mb-2" />
                      <p className="text-sm font-medium text-gray-700">
                        {uploading ? 'Uploading...' : 'Upload a photo'}
                      </p>
                      <p className="text-xs text-gray-400 mt-1">PNG, JPG, GIF up to 5MB</p>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoUpload}
                        disabled={uploading}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>
              </Field>
            </div>
          </section>

          {/* Logistics */}
          <section className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
            <h2 className="font-semibold text-gray-900 mb-4">Logistics</h2>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Status">
                <select value={form.status} onChange={e => set('status', e.target.value as OrderStatus)} className={inputCls()}>
                  {STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
              </Field>
              <Field label="Due Date" error={errors.due_date}>
                <input type="date" value={form.due_date} onChange={e => set('due_date', e.target.value)} className={inputCls(errors.due_date)} />
              </Field>
              <Field label="Fulfillment">
                <select value={form.pickup_or_delivery} onChange={e => set('pickup_or_delivery', e.target.value as 'pickup' | 'delivery')} className={inputCls()}>
                  <option value="pickup">Pickup</option>
                  <option value="delivery">Delivery</option>
                </select>
              </Field>
              {form.pickup_or_delivery === 'delivery' && (
                <Field label="Delivery Address">
                  <input type="text" value={form.delivery_address} onChange={e => set('delivery_address', e.target.value)} className={inputCls()} placeholder="123 Main St, City, State" />
                </Field>
              )}
            </div>
          </section>

          {/* Pricing */}
          <section className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
            <h2 className="font-semibold text-gray-900 mb-4">Pricing</h2>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Total Price ($)" error={errors.price}>
                <input type="number" min="0" step="0.01" value={form.price} onChange={e => set('price', e.target.value)} className={inputCls(errors.price)} placeholder="0.00" />
              </Field>
              <Field label="Deposit Paid ($)">
                <input type="number" min="0" step="0.01" value={form.deposit_paid} onChange={e => set('deposit_paid', e.target.value)} className={inputCls()} placeholder="0.00" />
              </Field>
            </div>
          </section>

          {/* Notes */}
          <section className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
            <h2 className="font-semibold text-gray-900 mb-4">Internal Notes</h2>
            <textarea value={form.internal_notes} onChange={e => set('internal_notes', e.target.value)} rows={3} className={`${inputCls()} resize-none`} placeholder="Staff-only notes about this order..." />
          </section>

          {/* Actions */}
          <div className="flex justify-end gap-3">
            <button type="button" onClick={onBack} className="px-5 py-2.5 text-sm font-medium text-gray-600 border border-gray-200 rounded-lg bg-white hover:border-gray-300 transition-colors">
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 px-5 py-2.5 bg-rose-500 hover:bg-rose-600 disabled:opacity-60 text-white text-sm font-medium rounded-lg transition-colors shadow-sm"
            >
              {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
              {orderId ? 'Save Changes' : 'Create Order'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
