import React, { useMemo, useState } from 'react';
import { Eye, ShoppingBag, Sparkles, Zap } from 'lucide-react';
import type { GarmentSize, Product, VisitorProfile, WashCategory } from '../types';

interface CatalogSectionProps {
  products: Product[];
  recommendations: Product[];
  visitorProfile: VisitorProfile | null;
  onFocusProduct: (product: Product) => void;
  onAddToCart: (product: Product, size: GarmentSize) => void;
  onBuyNow: (product: Product, size: GarmentSize) => void;
}

const CATEGORIES: Array<'All Drops' | WashCategory> = [
  'All Drops',
  'Winter Collection',
  'Acid Wash',
  'Calligraphy Series',
  'Heavyweight Solid',
];

export const CatalogSection: React.FC<CatalogSectionProps> = ({
  products,
  recommendations,
  visitorProfile,
  onFocusProduct,
  onAddToCart,
  onBuyNow,
}) => {
  const [filter, setFilter] = useState<'All Drops' | WashCategory>('All Drops');
  const [cardSizes, setCardSizes] = useState<Record<string, GarmentSize>>({});

  const recommendedSize = visitorProfile?.sizeProfile?.recommendedSize || null;

  const filteredProducts = useMemo(() => {
    if (filter === 'All Drops') return products;
    return products.filter((p) => p.category === filter);
  }, [products, filter]);

  const recentlyViewed = useMemo(() => {
    if (!visitorProfile?.viewedProductIds.length) return [];
    return visitorProfile.viewedProductIds
      .map((id) => products.find((p) => p.id === id))
      .filter((p): p is Product => Boolean(p))
      .slice(0, 3);
  }, [visitorProfile, products]);

  const getActiveSize = (p: Product): GarmentSize => {
    if (cardSizes[p.id]) return cardSizes[p.id];
    if (recommendedSize && (p.inventory[recommendedSize] ?? 0) > 0) return recommendedSize;
    const firstAvailable = (['M', 'L', 'XL', 'S', 'XXL'] as GarmentSize[]).find(
      (s) => (p.inventory[s] ?? 0) > 0
    );
    return firstAvailable || 'L';
  };

  const scrollToShowcase = (product: Product) => {
    onFocusProduct(product);
    const targetId =
      product.category === 'Winter Collection' ? 'winter-collection' : 'signature-drops';
    document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section id="catalog-grid" className="border-b border-zinc-800/80 bg-[#09090b]">
      <div className="mx-auto max-w-[1440px] px-6 py-14 sm:px-10 space-y-12">
        {/* Personalized Browsing Rotation Strip */}
        {(recentlyViewed.length > 0 || recommendations.length > 0) && (
          <div className="border border-zinc-800/80 bg-[#111114] p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-4">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#d4af37]" />
                <h3 className="font-display text-lg font-medium tracking-wide text-[#f4f4f0]">
                  {recentlyViewed.length > 0
                    ? 'Picked From Your Browsing History'
                    : 'Curated For Your Rotation'}
                </h3>
              </div>
              <span className="text-xs text-zinc-400">
                {recommendedSize
                  ? `Pre-matched to your Size ${recommendedSize}`
                  : 'Personalized by wash & silhouette affinity'}
              </span>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
              {(recentlyViewed.length > 0 ? recentlyViewed : recommendations.slice(0, 3)).map(
                (item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-4 border border-zinc-800/70 bg-zinc-950/60 p-3 transition-colors hover:border-zinc-700"
                  >
                    <img
                      src={item.image}
                      alt={item.name}
                      className="h-16 w-16 object-cover shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] text-zinc-400 truncate">
                        {item.category} · {item.gsm} GSM
                      </p>
                      <p className="text-sm font-medium text-white truncate">{item.name}</p>
                      <p className="font-mono-tabular text-xs text-[#d4af37] mt-0.5">
                        ৳{item.priceBdt.toLocaleString('en-US')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => scrollToShowcase(item)}
                      className="shrink-0 border border-zinc-800 px-2.5 py-1.5 text-[11px] font-medium text-zinc-300 hover:border-[#d4af37] hover:text-white"
                    >
                      Focus
                    </button>
                  </div>
                )
              )}
            </div>
          </div>
        )}

        {/* Section Header & Segmented Category Tabs */}
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-xs font-medium tracking-[0.16em] text-zinc-400 uppercase">
              Full Catalog
            </p>
            <h2 className="mt-1.5 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#f4f4f0]">
              Winter Collection &amp; Signature Drops
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Filter collection"
            className="flex flex-wrap items-center gap-1 bg-[#111114] p-1 border border-zinc-800"
          >
            {CATEGORIES.map((cat) => {
              const active = filter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(cat)}
                  className={`px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                    active ? 'bg-[#f4f4f0] text-[#09090b]' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* 3-Column Product Grid */}
        <div className="grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
          {filteredProducts.map((product) => {
            const activeSize = getActiveSize(product);
            const stock = product.inventory[activeSize] ?? 0;
            const totalStock = Object.values(product.inventory).reduce((a, b) => a + b, 0);

            return (
              <article
                key={product.id}
                className="group flex flex-col border border-zinc-800/80 bg-[#111114] transition-transform duration-300 hover:-translate-y-0.5 hover:border-zinc-700"
              >
                <div className="relative aspect-square overflow-hidden bg-zinc-950">
                  <img
                    src={product.image}
                    alt={product.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />

                  <button
                    type="button"
                    onClick={() => scrollToShowcase(product)}
                    className="absolute bottom-3 right-3 flex items-center gap-1.5 border border-white/25 bg-black/75 px-3 py-1.5 text-[11px] font-medium text-white transition-colors hover:border-[#d4af37] hover:text-[#d4af37]"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>Preview 3D</span>
                  </button>
                </div>

                <div className="flex flex-1 flex-col justify-between p-5 space-y-5">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-zinc-400">
                      <span>
                        {product.category} · {product.gsm} GSM
                      </span>
                      <span className="font-mono-tabular">
                        {totalStock > 0 ? `${totalStock} left` : 'Sold Out'}
                      </span>
                    </div>

                    <div className="mt-2 flex items-start justify-between gap-3">
                      <h3 className="text-base font-semibold text-[#f4f4f0] leading-snug">
                        {product.name}
                      </h3>
                      <div className="text-right shrink-0">
                        <span className="font-mono-tabular text-base font-semibold text-[#d4af37]">
                          ৳{product.priceBdt.toLocaleString('en-US')}
                        </span>
                      </div>
                    </div>
                    <p className="mt-1 text-xs text-zinc-400">{product.subtitle}</p>
                  </div>

                  <div className="space-y-3 border-t border-zinc-800/80 pt-4">
                    <div className="flex items-center justify-between gap-1.5">
                      {(['S', 'M', 'L', 'XL', 'XXL'] as GarmentSize[]).map((sz) => {
                        const qty = product.inventory[sz] ?? 0;
                        const active = activeSize === sz;
                        return (
                          <button
                            key={sz}
                            type="button"
                            disabled={qty === 0}
                            onClick={() =>
                              setCardSizes((prev) => ({ ...prev, [product.id]: sz }))
                            }
                            className={`h-8 flex-1 border text-[11px] font-semibold transition-colors ${
                              qty === 0
                                ? 'border-zinc-800/50 text-zinc-600 line-through cursor-not-allowed'
                                : active
                                ? 'border-[#d4af37] bg-[#d4af37] text-[#09090b]'
                                : 'border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-600'
                            }`}
                          >
                            {sz}
                          </button>
                        );
                      })}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={stock === 0}
                        onClick={() => onAddToCart(product, activeSize)}
                        className="flex h-11 items-center justify-center gap-1.5 border border-zinc-700 bg-zinc-950 px-3 text-xs font-semibold tracking-wider text-white uppercase transition-colors hover:border-[#d4af37] hover:text-[#d4af37] disabled:opacity-40 whitespace-nowrap"
                      >
                        <ShoppingBag className="h-3.5 w-3.5" />
                        <span>{stock > 0 ? `Add (${activeSize})` : 'Out'}</span>
                      </button>

                      <button
                        type="button"
                        disabled={stock === 0}
                        onClick={() => onBuyNow(product, activeSize)}
                        className="relative btn-shine overflow-hidden flex h-11 items-center justify-center gap-1.5 bg-[#d4af37] px-3 text-xs font-semibold tracking-wider text-[#09090b] uppercase transition-colors hover:bg-[#f4f4f0] disabled:opacity-40 whitespace-nowrap"
                      >
                        <Zap className="h-3.5 w-3.5" />
                        <span>Buy Now</span>
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};
