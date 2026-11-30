import { useCallback, useEffect, useMemo, useState } from 'react';
import { ExternalLink, Phone, ShoppingBag } from 'lucide-react';
import { AdminDashboard } from './components/AdminDashboard';
import { AuthModal } from './components/AuthModal';
import { CartDrawer } from './components/CartDrawer';
import { CatalogSection } from './components/CatalogSection';
import { CheckoutModal } from './components/CheckoutModal';
import { Navbar } from './components/Navbar';
import { RunwayRingCarousel } from './components/RunwayRingCarousel';
import { SizeRecommender } from './components/SizeRecommender';
import { WinterCollectionRing } from './components/WinterCollectionRing';
import { INITIAL_PRODUCTS } from './data/defaultCatalog';
import type {
  CartItem,
  GarmentSize,
  Order,
  Product,
  SizeProfile,
  UserAccount,
  VisitorProfile,
} from './types';

function getOrCreateVisitorId(): string {
  try {
    const existing = localStorage.getItem('h1_visitor_id');
    if (existing) return existing;
    const created = `vis_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
    localStorage.setItem('h1_visitor_id', created);
    return created;
  } catch {
    return 'vis_guest';
  }
}

export default function App() {
  const [visitorId] = useState<string>(() => getOrCreateVisitorId());
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [focusedProductId, setFocusedProductId] = useState<string>(
    INITIAL_PRODUCTS[0]?.id || ''
  );
  const [visitorProfile, setVisitorProfile] = useState<VisitorProfile | null>(null);
  const [recommendations, setRecommendations] = useState<Product[]>(
    INITIAL_PRODUCTS.slice(0, 3)
  );
  const [loading, setLoading] = useState(false);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('h1_bag_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });

  // Buy Now express checkout items (if triggered directly on a single product)
  const [buyNowItems, setBuyNowItems] = useState<CartItem[] | null>(null);

  // Admin auth token kept strictly in React memory
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserAccount | null>(null);

  const [activeView, setActiveView] = useState<'store' | 'admin'>('store');
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [toast, setToast] = useState('');

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? '' : prev));
    }, 2800);
  }, []);

  const fetchCatalogAndProfile = useCallback(async () => {
    try {
      const headers: Record<string, string> = { 'X-Visitor-Id': visitorId };
      if (authToken) headers.Authorization = `Bearer ${authToken}`;

      const [prodRes, persRes] = await Promise.all([
        fetch('/api/products'),
        fetch('/api/personalization', { headers }),
      ]);

      if (prodRes.ok && prodRes.headers.get('content-type')?.includes('application/json')) {
        const prodData = await prodRes.json();
        if (Array.isArray(prodData.products) && prodData.products.length > 0) {
          setProducts(prodData.products);
          setFocusedProductId((prev) => {
            if (prev && prodData.products.some((p: Product) => p.id === prev)) return prev;
            return prodData.products[0]?.id || '';
          });
        }
      }

      if (persRes.ok && persRes.headers.get('content-type')?.includes('application/json')) {
        const persData = await persRes.json();
        if (persData.profile) setVisitorProfile(persData.profile);
        if (Array.isArray(persData.recommendations) && persData.recommendations.length > 0) {
          setRecommendations(persData.recommendations);
        }
      }
    } catch {
      // Static hosting fallback keeps INITIAL_PRODUCTS active
    } finally {
      setLoading(false);
    }
  }, [visitorId, authToken]);

  useEffect(() => {
    fetchCatalogAndProfile();
  }, [fetchCatalogAndProfile]);

  useEffect(() => {
    try {
      localStorage.setItem('h1_bag_v1', JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  const winterProducts = useMemo(
    () => products.filter((p) => p.category === 'Winter Collection'),
    [products]
  );

  const teeProducts = useMemo(
    () => products.filter((p) => p.category !== 'Winter Collection'),
    [products]
  );

  const trackProductView = useCallback(
    async (product: Product) => {
      setFocusedProductId(product.id);
      setVisitorProfile((prev) => {
        const base: VisitorProfile = prev || {
          visitorId,
          viewedProductIds: [],
          preferredCategories: {},
          preferredColors: [],
          sizeProfile: null,
        };
        return {
          ...base,
          viewedProductIds: [
            product.id,
            ...base.viewedProductIds.filter((id) => id !== product.id),
          ].slice(0, 10),
          preferredCategories: {
            ...base.preferredCategories,
            [product.category]: (base.preferredCategories[product.category] || 0) + 1,
          },
          preferredColors: [
            product.colorName,
            ...base.preferredColors.filter((c) => c !== product.colorName),
          ].slice(0, 6),
        };
      });
      try {
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
          'X-Visitor-Id': visitorId,
        };
        if (authToken) headers.Authorization = `Bearer ${authToken}`;
        const res = await fetch('/api/personalization/view', {
          method: 'POST',
          headers,
          body: JSON.stringify({ productId: product.id }),
        });
        if (res.ok && res.headers.get('content-type')?.includes('application/json')) {
          const data = await res.json();
          if (data.profile) setVisitorProfile(data.profile);
        }
      } catch {
        // non-blocking telemetry
      }
    },
    [visitorId, authToken]
  );

  const handleAddToCart = useCallback(
    (product: Product, size: GarmentSize) => {
      const available = product.inventory[size] ?? 0;
      if (available <= 0) {
        showToast(`${product.name} (Size ${size}) is currently sold out.`);
        return;
      }
      setCart((prev) => {
        const existing = prev.find((i) => i.productId === product.id && i.size === size);
        if (existing) {
          const nextQty = Math.min(available, existing.quantity + 1);
          return prev.map((i) =>
            i.productId === product.id && i.size === size ? { ...i, quantity: nextQty } : i
          );
        }
        return [...prev, { productId: product.id, size, quantity: 1 }];
      });
      trackProductView(product);
      showToast(`Added ${product.name} (${size}) to cart.`);
    },
    [trackProductView, showToast]
  );

  const handleBuyNow = useCallback(
    (product: Product, size: GarmentSize) => {
      const available = product.inventory[size] ?? 0;
      if (available <= 0) {
        showToast(`${product.name} (Size ${size}) is currently sold out.`);
        return;
      }
      trackProductView(product);
      setBuyNowItems([{ productId: product.id, size, quantity: 1 }]);
      setCartOpen(false);
      setCheckoutOpen(true);
    },
    [trackProductView, showToast]
  );

  const handleBottomOrderNow = () => {
    if (cart.length > 0) {
      setBuyNowItems(null);
      setCheckoutOpen(true);
      return;
    }
    const targetProduct =
      products.find((p) => p.id === focusedProductId) || winterProducts[0] || products[0];
    if (!targetProduct) return;
    const prefSize = visitorProfile?.sizeProfile?.recommendedSize || 'M';
    const availableSize =
      (targetProduct.inventory[prefSize] ?? 0) > 0
        ? prefSize
        : ((['M', 'L', 'S', 'XL', 'XXL'] as GarmentSize[]).find(
            (s) => (targetProduct.inventory[s] ?? 0) > 0
          ) ?? 'M');
    handleBuyNow(targetProduct, availableSize);
  };

  const handleUpdateQty = (productId: string, size: GarmentSize, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.productId !== productId || item.size !== size) return item;
          const nextQty = item.quantity + delta;
          if (nextQty <= 0) return null;
          return { ...item, quantity: nextQty };
        })
        .filter((x): x is CartItem => Boolean(x))
    );
  };

  const handleRemoveItem = (productId: string, size: GarmentSize) => {
    setCart((prev) => prev.filter((i) => !(i.productId === productId && i.size === size)));
  };

  const handleOrderComplete = (order: Order) => {
    if (buyNowItems) {
      setBuyNowItems(null);
    } else {
      setCart([]);
    }
    fetchCatalogAndProfile();
    showToast(`Order ${order.id} confirmed.`);
  };

  const handleSizeProfileSaved = (sizeProfile: SizeProfile) => {
    setVisitorProfile((prev) =>
      prev
        ? { ...prev, sizeProfile }
        : {
            visitorId,
            viewedProductIds: [],
            preferredCategories: {},
            preferredColors: [],
            sizeProfile,
          }
    );
    showToast(`Recommended size ${sizeProfile.recommendedSize} saved to your profile.`);
  };

  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);
  const checkoutItems = buyNowItems || cart;

  return (
    <div className="min-h-screen bg-[#09090b] text-[#f4f4f0] flex flex-col">
      <Navbar
        cartCount={cartCount}
        user={user}
        activeView={activeView}
        onNavigateView={setActiveView}
        onOpenCart={() => setCartOpen(true)}
        onOpenAdminAccess={() => setAdminModalOpen(true)}
      />

      {activeView === 'admin' && user?.role === 'admin' && authToken ? (
        <AdminDashboard
          authToken={authToken}
          onExitAdmin={() => setActiveView('store')}
          onCatalogMutated={fetchCatalogAndProfile}
        />
      ) : (
        <main className="flex-1">
          {loading || products.length === 0 ? (
            <div className="mx-auto flex min-h-[70vh] max-w-[1440px] items-center justify-center px-6">
              <div className="flex flex-col items-center text-center space-y-4">
                <span className="flex h-16 w-16 items-center justify-center rounded-sm bg-white p-1.5">
                  <img
                    src="./assets/aistudio/image_e49812c9.png"
                    alt="HEAVEN ONE"
                    className="h-full w-full object-contain"
                  />
                </span>
                <p className="font-display text-2xl tracking-widest text-white uppercase">
                  HEAVEN ONE
                </p>
                <p className="text-xs text-zinc-400">Loading HEAVEN ONE...</p>
              </div>
            </div>
          ) : (
            <>
              {winterProducts.length > 0 && (
                <WinterCollectionRing
                  products={winterProducts}
                  focusedProductId={focusedProductId}
                  recommendedSize={visitorProfile?.sizeProfile?.recommendedSize || null}
                  onFocusProduct={trackProductView}
                  onAddToCart={handleAddToCart}
                  onBuyNow={handleBuyNow}
                  onOpenFitEngine={() =>
                    document.getElementById('fit-engine')?.scrollIntoView({ behavior: 'smooth' })
                  }
                />
              )}

              {teeProducts.length > 0 && (
                <RunwayRingCarousel
                  products={teeProducts}
                  focusedProductId={focusedProductId}
                  recommendedSize={visitorProfile?.sizeProfile?.recommendedSize || null}
                  onFocusProduct={trackProductView}
                  onAddToCart={handleAddToCart}
                  onBuyNow={handleBuyNow}
                  onOpenFitEngine={() =>
                    document.getElementById('fit-engine')?.scrollIntoView({ behavior: 'smooth' })
                  }
                />
              )}

              <CatalogSection
                products={products}
                recommendations={recommendations}
                visitorProfile={visitorProfile}
                onFocusProduct={trackProductView}
                onAddToCart={handleAddToCart}
                onBuyNow={handleBuyNow}
              />

              <SizeRecommender
                visitorId={visitorId}
                currentProfile={visitorProfile?.sizeProfile || null}
                onProfileSaved={handleSizeProfileSaved}
              />

              {/* Downside Direct Order, Facebook & Call Section */}
              <section
                aria-label="Direct Order & Contact"
                className="border-b border-zinc-800/80 bg-[#0b0b0e]"
              >
                <div className="mx-auto flex max-w-[1440px] flex-col lg:flex-row items-start lg:items-center justify-between gap-6 px-6 py-12 sm:px-10">
                  <div className="flex items-center gap-4">
                    <span className="flex h-14 w-14 items-center justify-center rounded-sm bg-white p-1.5 shrink-0">
                      <img
                        src="./assets/aistudio/image_e49812c9.png"
                        alt="HEAVEN ONE"
                        className="h-full w-full object-contain"
                      />
                    </span>
                    <div>
                      <p className="text-xs font-medium tracking-[0.16em] text-[#d4af37] uppercase">
                        Express Order &amp; Concierge
                      </p>
                      <h2 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-white">
                        Ready to Lock Your HEAVEN ONE Drop?
                      </h2>
                      <p className="mt-1 text-xs text-zinc-400">
                        Confirm instantly with bKash, Nagad, Upay, Bank Transfer, or Cash on Delivery.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
                    <a
                      href="https://www.facebook.com/heaven1one"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex h-12 items-center justify-center gap-2 border border-zinc-700 bg-[#141418] px-5 text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:border-[#d4af37] hover:text-[#d4af37] whitespace-nowrap"
                    >
                      <span>Facebook Page</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>

                    <a
                      href="tel:+8801884882449"
                      className="flex h-12 items-center justify-center gap-2 border border-zinc-700 bg-[#141418] px-5 text-xs font-semibold tracking-wider text-[#d4af37] transition-colors hover:border-[#d4af37] whitespace-nowrap"
                    >
                      <Phone className="h-3.5 w-3.5" />
                      <span className="font-mono-tabular">+8801884-882449</span>
                    </a>

                    <button
                      type="button"
                      onClick={handleBottomOrderNow}
                      className="relative btn-shine overflow-hidden flex h-12 flex-1 sm:flex-none items-center justify-center gap-2 bg-[#d4af37] px-8 text-xs font-semibold uppercase tracking-wider text-[#09090b] transition-colors hover:bg-[#f4f4f0] whitespace-nowrap"
                    >
                      <ShoppingBag className="h-4 w-4" />
                      <span>Order Now</span>
                    </button>
                  </div>
                </div>
              </section>
            </>
          )}
        </main>
      )}

      {/* Editorial Footer */}
      <footer className="border-t border-zinc-800/80 bg-[#09090b]">
        <div className="mx-auto flex max-w-[1440px] flex-col sm:flex-row items-start sm:items-center justify-between gap-6 px-6 py-10 sm:px-10 text-xs text-zinc-400">
          <div className="flex items-center gap-3.5">
            <span className="flex h-11 w-11 items-center justify-center rounded-sm bg-white p-1 shrink-0">
              <img
                src="./assets/aistudio/image_e49812c9.png"
                alt="HEAVEN ONE"
                className="h-full w-full object-contain"
              />
            </span>
            <div>
              <p className="font-display text-sm tracking-widest text-white uppercase">
                HEAVEN ONE
              </p>
              <p className="text-[11px] text-zinc-500">
                Winter Collection &amp; Streetwear Atelier · Dhaka
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <a
              href="https://www.facebook.com/heaven1one"
              target="_blank"
              rel="noopener noreferrer"
              className="text-zinc-300 hover:text-[#d4af37] transition-colors"
            >
              Facebook ↗
            </a>
            <a
              href="tel:+8801884882449"
              className="font-mono-tabular text-zinc-300 hover:text-[#d4af37] transition-colors"
            >
              +8801884-882449
            </a>
            <span>bKash · Nagad · Upay · Bank Transfer · COD</span>
            <span className="text-zinc-500">© {new Date().getFullYear()} HEAVEN ONE</span>
          </div>
        </div>
      </footer>

      {/* Modals & Drawers */}
      <CartDrawer
        open={cartOpen}
        items={cart}
        products={products}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onProceedToCheckout={() => {
          setBuyNowItems(null);
          setCartOpen(false);
          setCheckoutOpen(true);
        }}
      />

      <CheckoutModal
        open={checkoutOpen}
        items={checkoutItems}
        products={products}
        user={user}
        authToken={authToken}
        onClose={() => {
          setCheckoutOpen(false);
          setBuyNowItems(null);
        }}
        onOrderComplete={handleOrderComplete}
      />

      <AuthModal
        open={adminModalOpen}
        user={user}
        onClose={() => setAdminModalOpen(false)}
        onAuthenticated={(token, account) => {
          setAuthToken(token);
          setUser(account);
        }}
        onLogout={() => {
          setAuthToken(null);
          setUser(null);
          setActiveView('store');
        }}
        onOpenAdminDashboard={() => setActiveView('admin')}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 border border-[#d4af37]/60 bg-[#09090b]/95 px-5 py-3 text-xs font-medium text-[#f4f4f0] shadow-xl"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
