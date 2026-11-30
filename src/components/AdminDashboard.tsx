import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  Package,
  PlusCircle,
  RefreshCw,
  ShoppingCart,
} from 'lucide-react';
import type {
  AdminAnalytics,
  GarmentSize,
  Order,
  OrderStatus,
  Product,
  WashCategory,
} from '../types';

interface AdminDashboardProps {
  authToken: string;
  onExitAdmin: () => void;
  onCatalogMutated: () => void;
}

const SIZES: GarmentSize[] = ['S', 'M', 'L', 'XL', 'XXL'];
const IMAGE_PRESETS = [
  {
    label: 'Obsidian Acid-Wash Studio',
    url: './src/assets/images/heaven_acid_obsidian_tee_1796047146189.jpg',
  },
  {
    label: 'Dune Calligraphy Drop',
    url: './src/assets/images/heaven_calligraphy_sand_tee_1796047147064.jpg',
  },
  {
    label: 'Olive Heavy Puff Crest',
    url: './src/assets/images/heaven_olive_heavy_tee_1796047147255.jpg',
  },
  {
    label: 'Crimson Vintage Wash',
    url: './src/assets/images/heaven_crimson_wash_tee_1796047147589.jpg',
  },
  {
    label: 'Dhaka Model Lookbook',
    url: './src/assets/images/heaven_model_lookbook_hero_1796047148868.jpg',
  },
];

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  authToken,
  onExitAdmin,
  onCatalogMutated,
}) => {
  const [tab, setTab] = useState<'analytics' | 'inventory' | 'orders' | 'fb-sync'>('analytics');
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');

  // Inventory inline edits
  const [draftInv, setDraftInv] = useState<Record<string, Record<GarmentSize, number>>>({});
  const [draftPrice, setDraftPrice] = useState<Record<string, number>>({});

  // Facebook Drop Sync Form
  const [fbCaption, setFbCaption] = useState('');
  const [fbUrl, setFbUrl] = useState('https://www.facebook.com/heaven1one');
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<WashCategory>('Acid Wash');
  const [newPrice, setNewPrice] = useState(1490);
  const [newGsm, setNewGsm] = useState(265);
  const [newColorName, setNewColorName] = useState('Washed Graphite');
  const [newColorHex, setNewColorHex] = useState('#2b2d33');
  const [newPrintText, setNewPrintText] = useState('HEAVEN ONE');
  const [newImage, setNewImage] = useState(IMAGE_PRESETS[0].url);
  const [newStock, setNewStock] = useState(14);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const fetchOverview = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/overview', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = await res.json();
      if (res.ok) {
        setAnalytics(data.analytics);
        setOrders(data.orders);
        setProducts(data.products);
        const invMap: Record<string, Record<GarmentSize, number>> = {};
        const priceMap: Record<string, number> = {};
        for (const p of data.products as Product[]) {
          invMap[p.id] = { ...p.inventory };
          priceMap[p.id] = p.priceBdt;
        }
        setDraftInv(invMap);
        setDraftPrice(priceMap);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOverview();
  }, [authToken]);

  const handleSaveInventory = async (productId: string) => {
    const res = await fetch(`/api/admin/inventory/${productId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        inventory: draftInv[productId],
        priceBdt: draftPrice[productId],
      }),
    });
    if (res.ok) {
      notify('Inventory & pricing saved.');
      fetchOverview();
      onCatalogMutated();
    }
  };

  const handleOrderStatus = async (orderId: string, status: OrderStatus) => {
    const res = await fetch(`/api/admin/orders/${orderId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      notify(`Order ${orderId} updated to ${status}.`);
      fetchOverview();
      onCatalogMutated();
    }
  };

  const parseFacebookCaption = () => {
    if (!fbCaption.trim()) return;
    const lines = fbCaption.split('\n').map((l) => l.trim()).filter(Boolean);
    if (lines[0]) setNewName(lines[0].slice(0, 60));
    const priceMatch = fbCaption.match(/(?:৳|BDT|Tk\.?)\s*(\d{3,5})/i);
    if (priceMatch) setNewPrice(Number(priceMatch[1]));
    const gsmMatch = fbCaption.match(/(\d{3})\s*GSM/i);
    if (gsmMatch) setNewGsm(Number(gsmMatch[1]));
    if (/calligraphy|arabic|puff/i.test(fbCaption)) setNewCategory('Calligraphy Series');
    else if (/solid|garment/i.test(fbCaption)) setNewCategory('Heavyweight Solid');
    else setNewCategory('Acid Wash');
    notify('Parsed Facebook post fields into drop form.');
  };

  const handlePublishDrop = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/products', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        name: newName,
        category: newCategory,
        priceBdt: newPrice,
        gsm: newGsm,
        colorName: newColorName,
        colorHex: newColorHex,
        frontPrintText: newPrintText,
        facebookPostUrl: fbUrl,
        image: newImage,
        initialStockPerSize: newStock,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      notify(`Published "${data.product.name}" live to the storefront.`);
      setNewName('');
      setFbCaption('');
      fetchOverview();
      onCatalogMutated();
    } else {
      notify(data.error || 'Failed to publish drop.');
    }
  };

  const maxDailyRev = analytics
    ? Math.max(1000, ...analytics.dailySeries.map((d) => d.revenueBdt))
    : 1000;

  return (
    <main className="mx-auto max-w-[1440px] px-4 sm:px-8 py-10 space-y-8">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-6">
        <div className="flex items-center gap-4">
          <span className="flex h-12 w-12 items-center justify-center rounded-sm bg-white p-1 shrink-0">
            <img
              src="./assets/aistudio/image_e49812c9.png"
              alt="HEAVEN ONE"
              className="h-full w-full object-contain"
            />
          </span>
          <div>
            <p className="text-xs font-medium tracking-[0.16em] text-[#d4af37] uppercase">
              HEAVEN ONE · Operations Console
            </p>
            <h1 className="mt-1 font-display text-3xl sm:text-4xl font-semibold text-white">
              Inventory, Facebook Drops & Sales Analytics
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={fetchOverview}
            className="flex h-10 items-center gap-2 border border-zinc-800 px-3.5 text-xs font-medium text-zinc-300 hover:border-zinc-600 hover:text-white"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={onExitAdmin}
            className="flex h-10 items-center gap-2 bg-[#f4f4f0] px-4 text-xs font-semibold text-[#09090b] hover:bg-[#d4af37]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Storefront</span>
          </button>
        </div>
      </div>

      {toast && (
        <div
          role="status"
          className="border border-[#d4af37]/50 bg-[#d4af37]/10 px-4 py-2.5 text-xs font-medium text-[#d4af37]"
        >
          {toast}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-1 border border-zinc-800 bg-[#111114] p-1 w-fit">
        {[
          { id: 'analytics', label: 'Sales Analytics', icon: BarChart3 },
          { id: 'inventory', label: 'Inventory Matrix', icon: Package },
          { id: 'orders', label: `Orders (${orders.length})`, icon: ShoppingCart },
          { id: 'fb-sync', label: 'Publish FB Drop', icon: PlusCircle },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as typeof tab)}
              className={`flex items-center gap-2 px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                active ? 'bg-[#d4af37] text-[#09090b]' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {loading && !analytics ? (
        <div className="py-20 text-center text-sm text-zinc-400">Loading analytics...</div>
      ) : (
        <>
          {/* ANALYTICS TAB */}
          {tab === 'analytics' && analytics && (
            <div className="space-y-8">
              {/* 4 KPI Strip */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="border border-zinc-800 bg-[#111114] p-5">
                  <p className="text-xs text-zinc-400">Net Revenue (BDT)</p>
                  <p className="mt-2 font-mono-tabular text-3xl font-semibold text-[#d4af37]">
                    ৳{analytics.totalRevenueBdt.toLocaleString('en-US')}
                  </p>
                </div>
                <div className="border border-zinc-800 bg-[#111114] p-5">
                  <p className="text-xs text-zinc-400">Active Orders</p>
                  <p className="mt-2 font-mono-tabular text-3xl font-semibold text-white">
                    {analytics.totalOrders}
                  </p>
                </div>
                <div className="border border-zinc-800 bg-[#111114] p-5">
                  <p className="text-xs text-zinc-400">Avg. Order Value</p>
                  <p className="mt-2 font-mono-tabular text-3xl font-semibold text-white">
                    ৳{analytics.averageOrderValueBdt.toLocaleString('en-US')}
                  </p>
                </div>
                <div className="border border-zinc-800 bg-[#111114] p-5">
                  <p className="text-xs text-zinc-400">Low-Stock Size Alerts</p>
                  <p className="mt-2 font-mono-tabular text-3xl font-semibold text-amber-400">
                    {analytics.lowStockItems.length}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                {/* 7-Day Revenue SVG Bar Chart */}
                <div className="border border-zinc-800 bg-[#111114] p-6 lg:col-span-7">
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="font-display text-xl font-medium text-white">
                      7-Day Revenue Velocity
                    </h2>
                    <span className="font-mono-tabular text-xs text-zinc-400">BDT (৳)</span>
                  </div>
                  <div className="grid grid-cols-7 items-end gap-3 h-48 pt-4">
                    {analytics.dailySeries.map((day) => {
                      const pct = Math.max(6, Math.round((day.revenueBdt / maxDailyRev) * 100));
                      return (
                        <div key={day.date} className="flex flex-col items-center h-full justify-end gap-2">
                          <span className="font-mono-tabular text-[10px] text-zinc-400">
                            {day.revenueBdt > 0 ? `৳${(day.revenueBdt / 1000).toFixed(1)}k` : '—'}
                          </span>
                          <div className="w-full bg-zinc-900 flex-1 flex items-end">
                            <div
                              className="w-full bg-[#d4af37] transition-all duration-500"
                              style={{ height: `${pct}%` }}
                            />
                          </div>
                          <span className="font-mono-tabular text-[10px] text-zinc-400 whitespace-nowrap">
                            {day.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Payment Channel Breakdown */}
                <div className="border border-zinc-800 bg-[#111114] p-6 lg:col-span-5 space-y-5">
                  <h2 className="font-display text-xl font-medium text-white">
                    Bangladeshi Payment Channels
                  </h2>
                  <div className="space-y-4">
                    {(['bkash', 'nagad', 'upay', 'bank', 'cod'] as const).map((method) => {
                      const stat = analytics.paymentBreakdown[method];
                      const share =
                        analytics.totalRevenueBdt > 0
                          ? Math.round((stat.revenueBdt / analytics.totalRevenueBdt) * 100)
                          : 0;
                      return (
                        <div key={method} className="space-y-1.5">
                          <div className="flex justify-between text-xs">
                            <span className="uppercase font-semibold text-zinc-200">
                              {method} ({stat.count} orders)
                            </span>
                            <span className="font-mono-tabular text-[#d4af37]">
                              ৳{stat.revenueBdt.toLocaleString('en-US')} · {share}%
                            </span>
                          </div>
                          <div className="h-1.5 w-full bg-zinc-900">
                            <div
                              className="h-full bg-[#f4f4f0]"
                              style={{ width: `${share}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {analytics.lowStockItems.length > 0 && (
                    <div className="border-t border-zinc-800 pt-4 space-y-2">
                      <p className="flex items-center gap-1.5 text-xs font-semibold text-amber-400">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        <span>Restock Priority (≤ 5 units)</span>
                      </p>
                      <div className="space-y-1 max-h-28 overflow-y-auto text-xs text-zinc-400">
                        {analytics.lowStockItems.map((ls) => (
                          <div key={`${ls.productId}-${ls.size}`} className="flex justify-between">
                            <span className="truncate pr-2">
                              {ls.name} · Size {ls.size}
                            </span>
                            <span className="font-mono-tabular text-amber-300 shrink-0">
                              {ls.remaining} left
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* INVENTORY MATRIX TAB */}
          {tab === 'inventory' && (
            <div className="border border-zinc-800 bg-[#111114] overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-zinc-800 text-zinc-400 uppercase tracking-wider">
                    <th className="p-4 font-medium">Product</th>
                    <th className="p-4 font-medium">Price (৳)</th>
                    {SIZES.map((s) => (
                      <th key={s} className="p-4 font-medium text-center">
                        {s}
                      </th>
                    ))}
                    <th className="p-4 font-medium text-right">Sold</th>
                    <th className="p-4 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/70">
                  {products.map((p) => (
                    <tr key={p.id} className="hover:bg-zinc-900/40">
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <img src={p.image} alt={p.name} className="h-11 w-9 object-cover" />
                          <div>
                            <p className="font-semibold text-white">{p.name}</p>
                            <p className="font-mono-tabular text-[11px] text-zinc-400">{p.sku}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <input
                          type="number"
                          value={draftPrice[p.id] ?? p.priceBdt}
                          onChange={(e) =>
                            setDraftPrice((prev) => ({ ...prev, [p.id]: Number(e.target.value) }))
                          }
                          className="h-8 w-22 border border-zinc-800 bg-zinc-950 px-2 font-mono-tabular text-xs text-white"
                        />
                      </td>
                      {SIZES.map((s) => (
                        <td key={s} className="p-3 text-center">
                          <input
                            type="number"
                            min={0}
                            value={draftInv[p.id]?.[s] ?? p.inventory[s]}
                            onChange={(e) =>
                              setDraftInv((prev) => ({
                                ...prev,
                                [p.id]: {
                                  ...(prev[p.id] || p.inventory),
                                  [s]: Number(e.target.value),
                                },
                              }))
                            }
                            className="h-8 w-14 border border-zinc-800 bg-zinc-950 text-center font-mono-tabular text-xs text-white"
                          />
                        </td>
                      ))}
                      <td className="p-4 text-right font-mono-tabular text-zinc-300">
                        {p.soldCount}
                      </td>
                      <td className="p-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleSaveInventory(p.id)}
                          className="bg-[#f4f4f0] px-3 py-1.5 text-[11px] font-semibold text-[#09090b] hover:bg-[#d4af37]"
                        >
                          Save
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* ORDERS TAB */}
          {tab === 'orders' && (
            <div className="border border-zinc-800 bg-[#111114] overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-zinc-800 text-zinc-400 uppercase tracking-wider">
                    <th className="p-4 font-medium">Order ID</th>
                    <th className="p-4 font-medium">Customer</th>
                    <th className="p-4 font-medium">Items</th>
                    <th className="p-4 font-medium">Payment / TrxID</th>
                    <th className="p-4 font-medium text-right">Total</th>
                    <th className="p-4 font-medium text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/70">
                  {orders.map((ord) => (
                    <tr key={ord.id} className="hover:bg-zinc-900/40">
                      <td className="p-4 font-mono-tabular font-semibold text-white">
                        {ord.id}
                        <p className="text-[10px] font-normal text-zinc-500">
                          {new Date(ord.createdAt).toLocaleDateString()}
                        </p>
                      </td>
                      <td className="p-4">
                        <p className="text-white font-medium">{ord.customerName}</p>
                        <p className="font-mono-tabular text-zinc-400">{ord.customerPhone}</p>
                        <p className="text-[11px] text-zinc-500 truncate max-w-[180px]">
                          {ord.address}, {ord.city}
                        </p>
                      </td>
                      <td className="p-4 text-zinc-300">
                        {ord.items.map((it) => (
                          <div key={`${it.productId}-${it.size}`}>
                            {it.name} · {it.size} ×{it.quantity}
                          </div>
                        ))}
                      </td>
                      <td className="p-4">
                        <span className="uppercase font-semibold text-[#d4af37]">
                          {ord.paymentMethod}
                        </span>
                        {ord.paymentTrxId && (
                          <p className="font-mono-tabular text-zinc-300">Trx: {ord.paymentTrxId}</p>
                        )}
                        {ord.bankReference && (
                          <p className="font-mono-tabular text-zinc-300">Ref: {ord.bankReference}</p>
                        )}
                      </td>
                      <td className="p-4 text-right font-mono-tabular font-semibold text-white">
                        ৳{ord.totalBdt.toLocaleString('en-US')}
                      </td>
                      <td className="p-4 text-right">
                        <select
                          value={ord.status}
                          onChange={(e) =>
                            handleOrderStatus(ord.id, e.target.value as OrderStatus)
                          }
                          className="h-8 border border-zinc-800 bg-zinc-950 px-2 text-xs text-white focus:border-[#d4af37]"
                        >
                          <option value="Pending Verification">Pending Verification</option>
                          <option value="Confirmed">Confirmed</option>
                          <option value="Dispatched">Dispatched</option>
                          <option value="Delivered">Delivered</option>
                          <option value="Cancelled">Cancelled</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* DYNAMIC FACEBOOK DROP IMPORTER TAB */}
          {tab === 'fb-sync' && (
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              <div className="border border-zinc-800 bg-[#111114] p-6 lg:col-span-5 space-y-4">
                <h2 className="font-display text-xl font-medium text-white">
                  Import from Facebook Post (fb.com/heaven1one)
                </h2>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Paste any HEAVEN ONE Facebook product caption & post link below to auto-fill the
                  new 3D drop parameters.
                </p>
                <textarea
                  rows={5}
                  value={fbCaption}
                  onChange={(e) => setFbCaption(e.target.value)}
                  placeholder={`Example:\nMidnight Acid Calligraphy Drop Tee\n275 GSM Combed Cotton\nPrice: ৳1550\nAvailable S-XXL`}
                  className="w-full border border-zinc-800 bg-zinc-950 p-3 text-xs text-white focus:border-[#d4af37] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={parseFacebookCaption}
                  className="h-10 w-full border border-[#d4af37] text-xs font-semibold text-[#d4af37] hover:bg-[#d4af37] hover:text-[#09090b]"
                >
                  Auto-Parse Facebook Caption
                </button>
              </div>

              <form
                onSubmit={handlePublishDrop}
                className="border border-zinc-800 bg-[#111114] p-6 lg:col-span-7 space-y-4"
              >
                <h2 className="font-display text-xl font-medium text-white">
                  Publish Drop to Storefront
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs text-zinc-400 mb-1">Drop Title</label>
                    <input
                      required
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      placeholder="e.g. Winter Fleece Drop Hoodie"
                      className="h-10 w-full border border-zinc-800 bg-zinc-950 px-3 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Collection Category</label>
                    <select
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value as WashCategory)}
                      className="h-10 w-full border border-zinc-800 bg-zinc-950 px-3 text-sm text-white"
                    >
                      <option value="Winter Collection">Winter Collection</option>
                      <option value="Acid Wash">Acid Wash</option>
                      <option value="Calligraphy Series">Calligraphy Series</option>
                      <option value="Heavyweight Solid">Heavyweight Solid</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Price (BDT ৳)</label>
                    <input
                      required
                      type="number"
                      value={newPrice}
                      onChange={(e) => setNewPrice(Number(e.target.value))}
                      className="h-10 w-full border border-zinc-800 bg-zinc-950 px-3 font-mono-tabular text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Fabric Weight (GSM)</label>
                    <input
                      type="number"
                      value={newGsm}
                      onChange={(e) => setNewGsm(Number(e.target.value))}
                      className="h-10 w-full border border-zinc-800 bg-zinc-950 px-3 font-mono-tabular text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">
                      Initial Stock / Size
                    </label>
                    <input
                      type="number"
                      value={newStock}
                      onChange={(e) => setNewStock(Number(e.target.value))}
                      className="h-10 w-full border border-zinc-800 bg-zinc-950 px-3 font-mono-tabular text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Drop Colorway</label>
                    <div className="flex gap-2">
                      <input
                        type="color"
                        value={newColorHex}
                        onChange={(e) => setNewColorHex(e.target.value)}
                        className="h-10 w-12 border border-zinc-800 bg-zinc-950 p-1"
                      />
                      <input
                        value={newColorName}
                        onChange={(e) => setNewColorName(e.target.value)}
                        className="h-10 flex-1 border border-zinc-800 bg-zinc-950 px-3 text-sm text-white"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Graphic Label</label>
                    <input
                      value={newPrintText}
                      onChange={(e) => setNewPrintText(e.target.value)}
                      className="h-10 w-full border border-zinc-800 bg-zinc-950 px-3 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Studio Preset</label>
                    <select
                      value={newImage.startsWith('data:') ? '' : newImage}
                      onChange={(e) => {
                        if (e.target.value) setNewImage(e.target.value);
                      }}
                      className="h-10 w-full border border-zinc-800 bg-zinc-950 px-3 text-sm text-white"
                    >
                      <option value="" disabled>
                        Custom Uploaded Photo
                      </option>
                      {IMAGE_PRESETS.map((p) => (
                        <option key={p.url} value={p.url}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">
                      Or Upload Facebook T-Shirt Photo
                    </label>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        if (file.size > 2_000_000) {
                          notify('Photo must be under 2MB.');
                          return;
                        }
                        const reader = new FileReader();
                        reader.onload = () => {
                          if (typeof reader.result === 'string') {
                            setNewImage(reader.result);
                            notify('Facebook t-shirt photo loaded.');
                          }
                        };
                        reader.readAsDataURL(file);
                      }}
                      className="block w-full text-xs text-zinc-400 file:mr-3 file:border file:border-zinc-700 file:bg-zinc-900 file:px-3 file:py-2 file:text-xs file:text-white hover:file:border-[#d4af37]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs text-zinc-400 mb-1">Facebook Photo URL</label>
                    <input
                      value={fbUrl}
                      onChange={(e) => setFbUrl(e.target.value)}
                      className="h-10 w-full border border-zinc-800 bg-zinc-950 px-3 text-sm text-white"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="h-12 w-full bg-[#f4f4f0] text-xs font-semibold uppercase tracking-wider text-[#09090b] hover:bg-[#d4af37]"
                >
                  Publish Drop to Storefront
                </button>
              </form>
            </div>
          )}
        </>
      )}
    </main>
  );
};
