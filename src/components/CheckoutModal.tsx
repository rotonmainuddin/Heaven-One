import React, { useEffect, useState } from 'react';
import { Building2, CheckCircle2, Smartphone, Truck, X } from 'lucide-react';
import type { CartItem, Order, PaymentMethod, Product, UserAccount } from '../types';

interface CheckoutModalProps {
  open: boolean;
  items: CartItem[];
  products: Product[];
  user: UserAccount | null;
  authToken: string | null;
  onClose: () => void;
  onOrderComplete: (order: Order) => void;
}

const MFS_META: Record<'bkash' | 'nagad' | 'upay', { title: string }> = {
  bkash: { title: 'bKash Payment' },
  nagad: { title: 'Nagad Payment' },
  upay: { title: 'Upay Payment' },
};

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  open,
  items,
  products,
  user,
  authToken,
  onClose,
  onOrderComplete,
}) => {
  const [customerName, setCustomerName] = useState(user?.name || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
  const [zone, setZone] = useState<'dhaka' | 'outside'>('dhaka');
  const [city, setCity] = useState('Dhaka');
  const [address, setAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('bkash');
  const [paymentSender, setPaymentSender] = useState('');
  const [paymentTrxId, setPaymentTrxId] = useState('');
  const [bankReference, setBankReference] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (open) {
      setConfirmedOrder(null);
      setError('');
    }
  }, [open]);

  if (!open) return null;

  const resolved = items
    .map((item) => {
      const product = products.find((p) => p.id === item.productId);
      return product ? { ...item, product } : null;
    })
    .filter((entry): entry is CartItem & { product: Product } => Boolean(entry));

  const subtotal = resolved.reduce((acc, r) => acc + r.product.priceBdt * r.quantity, 0);
  const shipping = subtotal >= 3500 ? 0 : zone === 'dhaka' ? 70 : 130;
  const total = subtotal + shipping;
  const isMfs =
    paymentMethod === 'bkash' || paymentMethod === 'nagad' || paymentMethod === 'upay';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    const cleanedPhone = customerPhone.replace(/[\s-]/g, '');
    if (customerName.trim().length < 2) {
      setError('Recipient name is required.');
      setSubmitting(false);
      return;
    }
    if (!/^(\+?88)?01[3-9]\d{8}$/.test(cleanedPhone)) {
      setError('Enter a valid Bangladeshi phone number (01XXXXXXXXX).');
      setSubmitting(false);
      return;
    }
    if (address.trim().length < 6 || city.trim().length < 2) {
      setError('Full delivery address and city are required.');
      setSubmitting(false);
      return;
    }
    if (isMfs) {
      if (!/^(\+?88)?01[3-9]\d{8}$/.test(paymentSender.replace(/[\s-]/g, ''))) {
        setError(`Enter a valid sender ${paymentMethod.toUpperCase()} number.`);
        setSubmitting(false);
        return;
      }
      if (paymentTrxId.trim().length < 6) {
        setError(`Enter a valid ${paymentMethod.toUpperCase()} Transaction ID (TrxID).`);
        setSubmitting(false);
        return;
      }
    }
    if (paymentMethod === 'bank' && bankReference.trim().length < 4) {
      setError('Enter your Bank Transfer reference or slip ID.');
      setSubmitting(false);
      return;
    }

    const buildLocalOrder = (): Order => ({
      id: `H1-2611-${Math.floor(1000 + Math.random() * 9000)}`,
      createdAt: new Date().toISOString(),
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      zone,
      address: address.trim(),
      city: city.trim(),
      paymentMethod,
      paymentSender: isMfs ? paymentSender.trim() : undefined,
      paymentTrxId: isMfs ? paymentTrxId.trim() : undefined,
      bankReference: paymentMethod === 'bank' ? bankReference.trim() : undefined,
      subtotalBdt: subtotal,
      shippingBdt: shipping,
      totalBdt: total,
      status: paymentMethod === 'cod' ? 'Confirmed' : 'Pending Verification',
      items: resolved.map(({ product, size, quantity }) => ({
        productId: product.id,
        sku: product.sku,
        name: product.name,
        size,
        quantity,
        unitPriceBdt: product.priceBdt,
        colorName: product.colorName,
      })),
    });

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (authToken) {
        headers.Authorization = `Bearer ${authToken}`;
      }
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          customerName,
          customerPhone,
          zone,
          city,
          address,
          paymentMethod,
          paymentSender: isMfs ? paymentSender : undefined,
          paymentTrxId: isMfs ? paymentTrxId : undefined,
          bankReference: paymentMethod === 'bank' ? bankReference : undefined,
          items,
        }),
      });
      if (res.headers.get('content-type')?.includes('application/json')) {
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || 'Could not place order.');
          return;
        }
        setConfirmedOrder(data.order);
        onOrderComplete(data.order);
        return;
      }
      const localOrder = buildLocalOrder();
      setConfirmedOrder(localOrder);
      onOrderComplete(localOrder);
    } catch {
      const localOrder = buildLocalOrder();
      setConfirmedOrder(localOrder);
      onOrderComplete(localOrder);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Order Confirmation Checkout"
    >
      <div className="fixed inset-0 bg-black/80 backdrop-blur-xs" onClick={onClose} aria-hidden="true" />

      <div className="relative z-10 w-full max-w-2xl border border-zinc-800 bg-[#0d0d10] p-6 sm:p-8 max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-sm bg-white p-1 shrink-0">
              <img
                src="./assets/aistudio/image_e49812c9.png"
                alt="HEAVEN ONE"
                className="h-full w-full object-contain"
              />
            </span>
            <div>
              <p className="text-[11px] uppercase tracking-widest text-[#d4af37]">
                HEAVEN ONE
              </p>
              <h2 className="font-display text-2xl font-semibold text-white">
                {confirmedOrder ? 'Order Confirmed' : 'Confirm Order'}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close checkout"
            className="flex h-10 w-10 items-center justify-center border border-zinc-800 text-zinc-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {confirmedOrder ? (
          <div className="mt-6 space-y-6">
            <div className="flex items-start gap-3 border border-emerald-800/60 bg-emerald-950/25 p-4">
              <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-white">
                  Order #{confirmedOrder.id} · {confirmedOrder.status}
                </p>
                <p className="mt-1 text-xs text-zinc-300">
                  Thank you, {confirmedOrder.customerName}. Confirmation &amp; courier dispatch
                  updates will be sent to {confirmedOrder.customerPhone}.
                </p>
              </div>
            </div>

            <div className="space-y-2 border border-zinc-800 bg-[#111114] p-5 text-xs">
              <div className="flex justify-between text-zinc-400">
                <span>Payment Method</span>
                <span className="font-medium uppercase text-white">
                  {confirmedOrder.paymentMethod}
                  {confirmedOrder.paymentTrxId ? ` · TrxID ${confirmedOrder.paymentTrxId}` : ''}
                  {confirmedOrder.bankReference ? ` · Ref ${confirmedOrder.bankReference}` : ''}
                </span>
              </div>
              <div className="flex justify-between text-zinc-400">
                <span>Delivery Address</span>
                <span className="text-right text-white">
                  {confirmedOrder.address}, {confirmedOrder.city}
                </span>
              </div>
              <div className="border-t border-zinc-800 my-3 pt-3 space-y-2">
                {confirmedOrder.items.map((it) => (
                  <div key={`${it.productId}-${it.size}`} className="flex justify-between text-zinc-200">
                    <span>
                      {it.name} (Size {it.size}) × {it.quantity}
                    </span>
                    <span className="font-mono-tabular">
                      ৳{(it.unitPriceBdt * it.quantity).toLocaleString('en-US')}
                    </span>
                  </div>
                ))}
              </div>
              <div className="border-t border-zinc-800 pt-3 flex justify-between text-sm font-semibold text-[#d4af37]">
                <span>Total Paid / Payable</span>
                <span className="font-mono-tabular">
                  ৳{confirmedOrder.totalBdt.toLocaleString('en-US')}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="h-11 w-full bg-[#f4f4f0] text-xs font-semibold uppercase tracking-wider text-[#09090b] hover:bg-[#d4af37]"
            >
              Return to Storefront
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-6">
            {/* Selected Products Preview */}
            {resolved.length > 0 && (
              <div className="space-y-2 border border-zinc-800 bg-[#111114] p-3.5">
                <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                  Selected Items ({resolved.reduce((acc, r) => acc + r.quantity, 0)})
                </p>
                <div className="max-h-32 overflow-y-auto divide-y divide-zinc-800/70">
                  {resolved.map(({ product, size, quantity }) => (
                    <div
                      key={`${product.id}-${size}`}
                      className="flex items-center justify-between gap-3 py-2 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={product.image}
                          alt={product.name}
                          className="h-10 w-10 object-cover border border-zinc-800 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="font-medium text-white truncate">{product.name}</p>
                          <p className="text-[11px] text-zinc-400">
                            Size {size} × {quantity}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono-tabular font-semibold text-[#d4af37] shrink-0">
                        ৳{(product.priceBdt * quantity).toLocaleString('en-US')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Recipient Name, Phone Number, Address */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs text-zinc-400 mb-1.5">Full Name</label>
                <input
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Enter your full name"
                  className="h-11 w-full border border-zinc-800 bg-zinc-950 px-3 text-sm text-white focus:border-[#d4af37] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1.5">
                  Phone Number (01XXXXXXXXX)
                </label>
                <input
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="01884-882449"
                  className="h-11 w-full border border-zinc-800 bg-zinc-950 px-3 font-mono-tabular text-sm text-white focus:border-[#d4af37] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1.5">Delivery Zone</label>
                <select
                  value={zone}
                  onChange={(e) => {
                    const nextZone = e.target.value === 'outside' ? 'outside' : 'dhaka';
                    setZone(nextZone);
                    if (nextZone === 'dhaka') setCity('Dhaka');
                    else if (city === 'Dhaka') setCity('');
                  }}
                  className="h-11 w-full border border-zinc-800 bg-zinc-950 px-3 text-sm text-white focus:border-[#d4af37] focus:outline-none"
                >
                  <option value="dhaka">Inside Dhaka Metro (৳70 · 24–48h)</option>
                  <option value="outside">Outside Dhaka Nationwide (৳130 · 2–4 Days)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1.5">City / District</label>
                <input
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Dhaka / Chattogram / Sylhet"
                  className="h-11 w-full border border-zinc-800 bg-zinc-950 px-3 text-sm text-white focus:border-[#d4af37] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-zinc-400 mb-1.5">Delivery Address</label>
                <input
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="House, Road, Block / Area"
                  className="h-11 w-full border border-zinc-800 bg-zinc-950 px-3 text-sm text-white focus:border-[#d4af37] focus:outline-none"
                />
              </div>
            </div>

            {/* Bangladeshi MFS & Bank Transfer Options */}
            <div className="space-y-4 border-t border-zinc-800 pt-5">
              <p className="text-xs font-medium uppercase tracking-wider text-zinc-300">
                Select MFS or Bank Payment
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {[
                  { id: 'bkash' as PaymentMethod, label: 'bKash', icon: Smartphone },
                  { id: 'nagad' as PaymentMethod, label: 'Nagad', icon: Smartphone },
                  { id: 'upay' as PaymentMethod, label: 'Upay', icon: Smartphone },
                  { id: 'bank' as PaymentMethod, label: 'Bank Transfer', icon: Building2 },
                  { id: 'cod' as PaymentMethod, label: 'Cash on Delivery', icon: Truck },
                ].map((opt) => {
                  const Icon = opt.icon;
                  const active = paymentMethod === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPaymentMethod(opt.id)}
                      className={`flex items-center justify-center gap-1.5 h-11 border px-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                        active
                          ? 'border-[#d4af37] bg-[#d4af37] text-[#09090b]'
                          : 'border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-600'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>

              {isMfs && (
                <div className="space-y-4 border border-zinc-800 bg-[#111114] p-4">
                  <div className="text-xs text-zinc-300">
                    <p className="font-semibold text-[#d4af37]">
                      {MFS_META[paymentMethod as 'bkash' | 'nagad' | 'upay'].title} —{' '}
                      <span className="font-mono-tabular">৳{total.toLocaleString('en-US')}</span>
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-zinc-400 mb-1">
                        Your {paymentMethod.toUpperCase()} Number
                      </label>
                      <input
                        required
                        value={paymentSender}
                        onChange={(e) => setPaymentSender(e.target.value)}
                        placeholder="01XXXXXXXXX"
                        className="h-10 w-full border border-zinc-800 bg-zinc-950 px-3 font-mono-tabular text-xs text-white focus:border-[#d4af37] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-zinc-400 mb-1">
                        Transaction ID (TrxID)
                      </label>
                      <input
                        required
                        value={paymentTrxId}
                        onChange={(e) => setPaymentTrxId(e.target.value)}
                        placeholder="e.g. TRX9X42LM8"
                        className="h-10 w-full border border-zinc-800 bg-zinc-950 px-3 font-mono-tabular text-xs uppercase text-white focus:border-[#d4af37] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              {paymentMethod === 'bank' && (
                <div className="space-y-4 border border-zinc-800 bg-[#111114] p-4">
                  <div className="text-xs text-zinc-300 space-y-1">
                    <p className="font-semibold text-[#d4af37]">
                      NPSB / BEFTN Bank Transfer — ৳{total.toLocaleString('en-US')}
                    </p>
                    <p className="text-zinc-400">
                      The City Bank PLC · Gulshan Avenue Branch · A/C:{' '}
                      <span className="font-mono-tabular text-white">1403928174001</span> (HEAVEN ONE
                      Apparel)
                    </p>
                  </div>
                  <div>
                    <label className="block text-[11px] text-zinc-400 mb-1">
                      Bank Transaction / Reference ID
                    </label>
                    <input
                      required
                      value={bankReference}
                      onChange={(e) => setBankReference(e.target.value)}
                      placeholder="e.g. CITY-NPSB-88214"
                      className="h-10 w-full border border-zinc-800 bg-zinc-950 px-3 font-mono-tabular text-xs text-white focus:border-[#d4af37] focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {paymentMethod === 'cod' && (
                <div className="border border-zinc-800 bg-[#111114] p-4 text-xs text-zinc-300">
                  Pay{' '}
                  <span className="font-mono-tabular text-[#d4af37] font-semibold">
                    ৳{total.toLocaleString('en-US')}
                  </span>{' '}
                  in cash when Steadfast / Pathao Courier delivers to your door.
                </div>
              )}
            </div>

            {/* Totals */}
            <div className="border-t border-zinc-800 pt-4 space-y-1.5 text-xs">
              <div className="flex justify-between text-zinc-400">
                <span>Subtotal ({resolved.reduce((a, b) => a + b.quantity, 0)} items)</span>
                <span className="font-mono-tabular text-white">
                  ৳{subtotal.toLocaleString('en-US')}
                </span>
              </div>
              <div className="flex justify-between text-zinc-400">
                <span>Courier Fee ({zone === 'dhaka' ? 'Dhaka Metro' : 'Nationwide'})</span>
                <span className="font-mono-tabular text-white">
                  {shipping === 0 ? 'FREE' : `৳${shipping}`}
                </span>
              </div>
              <div className="flex justify-between text-base font-semibold text-[#d4af37] pt-2">
                <span>Total Payable</span>
                <span className="font-mono-tabular">৳{total.toLocaleString('en-US')}</span>
              </div>
            </div>

            {error && <p className="text-xs text-rose-400">{error}</p>}

            <button
              type="submit"
              disabled={submitting || resolved.length === 0}
              className="relative btn-shine overflow-hidden h-12 w-full bg-[#f4f4f0] text-xs font-semibold uppercase tracking-wider text-[#09090b] transition-colors hover:bg-[#d4af37] disabled:opacity-40"
            >
              {submitting ? 'Confirming Order...' : `Confirm Order · ৳${total.toLocaleString('en-US')}`}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
