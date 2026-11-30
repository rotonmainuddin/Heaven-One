import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  Maximize2,
  Pause,
  Phone,
  Play,
  Plus,
  ShoppingBag,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import type { GarmentSize, Product } from '../types';

interface WinterCollectionRingProps {
  products: Product[];
  focusedProductId?: string;
  recommendedSize?: GarmentSize | null;
  onFocusProduct: (product: Product) => void;
  onAddToCart: (product: Product, size: GarmentSize) => void;
  onBuyNow: (product: Product, size: GarmentSize) => void;
  onOpenFitEngine: () => void;
}

const K = 78;
const C = 2 * Math.sqrt(K);

export const WinterCollectionRing: React.FC<WinterCollectionRingProps> = ({
  products,
  focusedProductId,
  recommendedSize,
  onFocusProduct,
  onAddToCart,
  onBuyNow,
  onOpenFitEngine,
}) => {
  const items = products;
  const count = items.length;
  const stageRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);
  const thumbRailRef = useRef<HTMLDivElement | null>(null);

  const [activeIndex, setActiveIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [engaged, setEngaged] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [selectedSizes, setSelectedSizes] = useState<Record<string, GarmentSize>>({});

  const springRef = useRef({
    cur: -0.9,
    target: 0,
    vel: 0,
    dragging: false,
    startX: 0,
    startTarget: 0,
    moved: false,
    samples: [] as Array<{ x: number; t: number }>,
  });

  const activeItem = items[activeIndex] || items[0];
  const currentSize: GarmentSize =
    (activeItem && selectedSizes[activeItem.id]) || recommendedSize || 'M';

  const moveTo = (nextTarget: number) => {
    if (count === 0) return;
    springRef.current.target = nextTarget;
    const mod = ((Math.round(nextTarget) % count) + count) % count;
    setActiveIndex(mod);
  };

  const stepNext = () => {
    moveTo(Math.round(springRef.current.target) + 1);
  };

  const stepPrev = () => {
    moveTo(Math.round(springRef.current.target) - 1);
  };

  const goToIndex = (i: number) => {
    if (count === 0) return;
    const curIdx = ((Math.round(springRef.current.target) % count) + count) % count;
    let d = (((i - curIdx) % count) + count) % count;
    if (d > count / 2) d -= count;
    moveTo(Math.round(springRef.current.target) + d);
  };

  useEffect(() => {
    if (!focusedProductId || count === 0) return;
    const idx = items.findIndex((p) => p.id === focusedProductId);
    if (idx !== -1 && idx !== activeIndex) {
      goToIndex(idx);
    }
  }, [focusedProductId, count]);

  // Keep active thumbnail smoothly centered in the 23-item rail
  useEffect(() => {
    const rail = thumbRailRef.current;
    if (!rail) return;
    const activeThumb = rail.children[activeIndex] as HTMLElement | undefined;
    if (activeThumb) {
      const targetLeft =
        activeThumb.offsetLeft - rail.clientWidth / 2 + activeThumb.clientWidth / 2;
      rail.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
    }
  }, [activeIndex]);

  // Gentle auto-rotation
  useEffect(() => {
    if (!playing || engaged || zoomOpen || count < 2) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;
    const timer = window.setInterval(() => {
      if (!springRef.current.dragging && !document.hidden) {
        stepNext();
      }
    }, 4500);
    return () => window.clearInterval(timer);
  }, [playing, engaged, zoomOpen, count]);

  useEffect(() => {
    if (!zoomOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setZoomOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [zoomOpen]);

  // Ultra-smooth 60/120fps GPU-composited 3D carousel loop
  useEffect(() => {
    if (count === 0) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      springRef.current.cur = springRef.current.target;
    }

    let rafId = 0;
    let lastTime = performance.now();

    const renderCarousel = (cur: number) => {
      const stage = stageRef.current;
      if (!stage) return;
      const W = stage.clientWidth || 720;
      const isMobile = W < 640;
      const cx = W * 0.5;
      const R = isMobile ? W * 0.85 : W * 0.72;
      const P = isMobile ? W * 1.9 : W * 1.85;
      const step = (Math.PI * 2) / count;

      for (let i = 0; i < count; i++) {
        const el = cardRefs.current[i];
        if (!el) continue;

        let phi = ((i - cur) * step) % (Math.PI * 2);
        if (phi > Math.PI) phi -= Math.PI * 2;
        if (phi <= -Math.PI) phi += Math.PI * 2;

        const cosPhi = Math.cos(phi);
        const opacity = Math.max(0, Math.min(1, (cosPhi - 0.35) / 0.45));
        if (opacity <= 0.01) {
          el.style.opacity = '0';
          el.style.visibility = 'hidden';
          el.style.pointerEvents = 'none';
          continue;
        }

        const zDepth = R * (1 - cosPhi);
        const persp = P / (P + zDepth);
        const slotDist = Math.abs(phi) / step;
        const focusBoost = Math.max(0, Math.min(1, 1 - slotDist));
        const scale = persp * (0.94 + 0.14 * focusBoost);
        const x = cx + R * Math.sin(phi) * persp;
        const yLift = -(1 - persp) * (isMobile ? 28 : 54);
        const rotateY = -phi * 28;
        const zIndex = Math.round(scale * 1000);

        el.style.visibility = 'visible';
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${yLift.toFixed(1)}px, 0) translate(-50%, -50%) perspective(950px) rotateY(${rotateY.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
        el.style.opacity = opacity.toFixed(3);
        el.style.zIndex = String(zIndex);
        el.style.pointerEvents = opacity < 0.35 ? 'none' : 'auto';
      }
    };

    const tick = () => {
      const now = performance.now();
      const dt = Math.min(0.032, (now - lastTime) / 1000);
      lastTime = now;

      const s = springRef.current;
      if (s.dragging) {
        // Soft exponential follow during active pointer drag for butter-smooth touch/mouse glide
        const follow = 1 - Math.exp(-26 * dt);
        s.cur += (s.target - s.cur) * follow;
      } else {
        const subSteps = 3;
        const h = dt / subSteps;
        for (let k = 0; k < subSteps; k++) {
          const acc = -K * (s.cur - s.target) - C * s.vel;
          s.vel += acc * h;
          s.cur += s.vel * h;
        }
        if (Math.abs(s.cur - s.target) < 0.0005 && Math.abs(s.vel) < 0.0005) {
          s.cur = s.target;
          s.vel = 0;
        }
      }

      renderCarousel(s.cur);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [count]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const s = springRef.current;
    s.dragging = true;
    s.moved = false;
    s.startX = e.clientX;
    s.startTarget = s.target;
    s.samples = [{ x: e.clientX, t: performance.now() }];
    setEngaged(true);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = springRef.current;
    if (!s.dragging) return;
    const dx = e.clientX - s.startX;
    if (Math.abs(dx) > 6) s.moved = true;
    const W = stageRef.current?.clientWidth || 720;
    const unit = Math.max(95, W * 0.22);
    s.target = s.startTarget - dx / unit;
    s.samples.push({ x: e.clientX, t: performance.now() });
    if (s.samples.length > 6) s.samples.shift();

    const mod = ((Math.round(s.target) % count) + count) % count;
    if (mod !== activeIndex) {
      setActiveIndex(mod);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = springRef.current;
    if (!s.dragging) return;
    s.dragging = false;
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      // ignore if already released
    }
    const first = s.samples[0];
    const last = s.samples[s.samples.length - 1];
    const vx = first && last && last.t > first.t ? (last.x - first.x) / (last.t - first.t) : 0;
    const W = stageRef.current?.clientWidth || 720;
    const unit = Math.max(95, W * 0.22);
    const from = Math.round(s.target);
    let next = Math.round(s.target - (vx * 220) / unit);
    if (next === Math.round(s.startTarget) && Math.abs(vx) > 0.25) {
      next = from + (vx < 0 ? 1 : -1);
    }
    s.vel = -(vx * 1000) / unit;
    moveTo(next);
  };

  if (!activeItem) return null;

  const stockForSize = activeItem.inventory[currentSize] ?? 0;

  return (
    <section
      id="winter-collection"
      className="relative border-b border-zinc-800/80 bg-[#0b0b0e]"
      aria-label="Winter Collection"
    >
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Left: Winter Collection 3D Stage */}
        <div className="flex flex-col justify-between px-6 py-8 sm:px-10 lg:col-span-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-sm bg-white p-1.5 shrink-0 shadow-md">
                <img
                  src="./assets/aistudio/image_e49812c9.png"
                  alt="HEAVEN ONE emblem"
                  className="h-full w-full object-contain"
                />
              </div>
              <div>
                <p className="text-xs font-medium tracking-[0.16em] text-[#d4af37] uppercase">
                  HEAVEN ONE
                </p>
                <h1 className="mt-1 font-display text-3xl sm:text-5xl font-semibold tracking-tight text-[#f4f4f0] [text-wrap:balance]">
                  Winter Collection
                </h1>
              </div>
            </div>

            {/* Direct Facebook & Call Action Buttons */}
            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href="https://www.facebook.com/heaven1one"
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-10 items-center gap-2 border border-zinc-700 bg-[#141418] px-4 text-xs font-semibold text-zinc-100 transition-colors hover:border-[#d4af37] hover:text-[#d4af37] whitespace-nowrap"
              >
                <span>Facebook Page</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <a
                href="tel:+8801884882449"
                className="flex h-10 items-center gap-2 bg-[#d4af37] px-4 text-xs font-semibold text-[#09090b] transition-colors hover:bg-[#f4f4f0] whitespace-nowrap"
              >
                <Phone className="h-3.5 w-3.5" />
                <span className="font-mono-tabular">+8801884-882449</span>
              </a>
            </div>
          </div>

          <p className="mt-3 text-xs text-zinc-400">
            Drag left or right to rotate through all {count} Winter Collection pieces smoothly, or
            tap the center garment for detail view.
          </p>

          {/* 3D Carousel Stage */}
          <div
            ref={stageRef}
            tabIndex={0}
            role="region"
            aria-roledescription="carousel"
            aria-label="Winter Collection Gallery"
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight') {
                e.preventDefault();
                setEngaged(true);
                stepNext();
              } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                setEngaged(true);
                stepPrev();
              }
            }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="relative my-5 h-[360px] sm:h-[430px] w-full overflow-hidden touch-pan-y select-none cursor-grab active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-[#d4af37]"
          >
            {items.map((item, idx) => {
              const isFront = idx === activeIndex;
              return (
                <div
                  key={item.id}
                  ref={(el) => {
                    cardRefs.current[idx] = el;
                  }}
                  onClick={() => {
                    if (springRef.current.moved) return;
                    if (!isFront) {
                      setEngaged(true);
                      goToIndex(idx);
                      onFocusProduct(item);
                    } else {
                      setEngaged(true);
                      setZoomOpen(true);
                      onFocusProduct(item);
                    }
                  }}
                  style={{ top: '50%', left: 0 }}
                  className="absolute w-[235px] sm:w-[295px] will-change-transform"
                >
                  <div
                    className={`group overflow-hidden border transition-colors ${
                      isFront
                        ? 'border-[#d4af37]/90 bg-[#141418] shadow-[0_30px_60px_-18px_rgba(0,0,0,0.9)] cursor-zoom-in'
                        : 'border-zinc-800 bg-[#111114] cursor-pointer'
                    }`}
                  >
                    <div className="relative aspect-square overflow-hidden bg-zinc-900">
                      <img
                        src={item.image}
                        alt={item.name}
                        draggable={false}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
                      {isFront && (
                        <span className="absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/70 border border-white/25 text-white opacity-90 group-hover:border-[#d4af37] group-hover:text-[#d4af37]">
                          <Maximize2 className="h-3.5 w-3.5" />
                        </span>
                      )}
                      <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2">
                        <div className="min-w-0">
                          <span className="block font-mono-tabular text-[11px] font-medium text-zinc-300">
                            {String(idx + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
                          </span>
                          <span className="block text-xs font-semibold text-white truncate">
                            {item.frontPrintText}
                          </span>
                        </div>
                        <span className="font-mono-tabular text-xs font-semibold text-[#d4af37] shrink-0">
                          ৳{item.priceBdt.toLocaleString('en-US')}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* 23-Item Thumbnail Strip + Prev/Play/Next */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setEngaged(true);
                stepPrev();
              }}
              aria-label="Previous winter look"
              className="flex h-11 w-11 items-center justify-center border border-zinc-800 text-zinc-300 transition-colors hover:border-[#d4af37] hover:text-white shrink-0"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>

            <div
              ref={thumbRailRef}
              className="flex flex-1 items-center gap-2 overflow-x-auto py-1 scroll-smooth"
            >
              {items.map((item, idx) => {
                const isCurrent = idx === activeIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setEngaged(true);
                      goToIndex(idx);
                      onFocusProduct(item);
                    }}
                    aria-label={`Select ${item.name}`}
                    className={`relative h-12 w-12 shrink-0 overflow-hidden border transition-all ${
                      isCurrent
                        ? 'border-[#d4af37] scale-105 opacity-100'
                        : 'border-zinc-800 opacity-55 hover:opacity-90'
                    }`}
                  >
                    <img
                      src={item.image}
                      alt={item.name}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                setEngaged(false);
                setPlaying((p) => !p);
              }}
              aria-pressed={playing}
              aria-label={playing ? 'Pause rotation' : 'Auto rotate'}
              className="flex h-11 w-11 items-center justify-center border border-zinc-800 text-zinc-300 transition-colors hover:border-[#d4af37] hover:text-white shrink-0"
            >
              {playing && !engaged ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            </button>

            <button
              type="button"
              onClick={() => {
                setEngaged(true);
                stepNext();
              }}
              aria-label="Next winter look"
              className="flex h-11 w-11 items-center justify-center border border-zinc-800 text-zinc-300 transition-colors hover:border-[#d4af37] hover:text-white shrink-0"
            >
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Right: Selected Winter Garment Panel with Add to Cart + Buy Now */}
        <div className="flex flex-col justify-between border-t lg:border-t-0 lg:border-l border-zinc-800/80 bg-[#111114] p-6 sm:p-8 lg:col-span-4">
          <div className="space-y-6">
            <div className="flex items-baseline justify-between border-b border-zinc-800 pb-4">
              <h2 className="font-display text-xl font-medium tracking-wide text-[#f4f4f0]">
                Selected Look
              </h2>
              <span className="font-mono-tabular text-xs text-zinc-400">
                Style {String(activeIndex + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
              </span>
            </div>

            <div className="flex gap-4">
              <img
                src={activeItem.image}
                alt={activeItem.name}
                className="h-28 w-28 object-cover border border-zinc-800 shrink-0"
              />
              <div className="flex flex-col justify-between min-w-0">
                <div>
                  <p className="text-[11px] font-medium tracking-wider text-zinc-400 uppercase">
                    Winter Collection · {activeItem.gsm} GSM
                  </p>
                  <h3 className="mt-1 text-base font-semibold text-[#f4f4f0] leading-snug">
                    {activeItem.name}
                  </h3>
                  <p className="mt-1 text-xs text-zinc-400">{activeItem.subtitle}</p>
                </div>
                <div className="flex items-baseline gap-2.5 mt-2">
                  <span className="font-mono-tabular text-xl font-semibold text-[#d4af37]">
                    ৳{activeItem.priceBdt.toLocaleString('en-US')}
                  </span>
                  {activeItem.compareAtBdt && (
                    <span className="font-mono-tabular text-xs text-zinc-500 line-through">
                      ৳{activeItem.compareAtBdt.toLocaleString('en-US')}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 border-t border-zinc-800/80 pt-4 text-xs">
              <div>
                <p className="text-zinc-500">Colorway</p>
                <p className="mt-0.5 font-medium text-zinc-200">{activeItem.colorName}</p>
              </div>
              <div>
                <p className="text-zinc-500">Fabric</p>
                <p className="mt-0.5 font-medium text-zinc-200 truncate">{activeItem.fabric}</p>
              </div>
            </div>

            <div className="space-y-2.5 border-t border-zinc-800/80 pt-5">
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span>
                  Select Size{' '}
                  {recommendedSize && (
                    <span className="text-[#d4af37]">· Fit Match: {recommendedSize}</span>
                  )}
                </span>
                <button
                  type="button"
                  onClick={onOpenFitEngine}
                  className="inline-flex items-center gap-1 text-[#d4af37] hover:underline underline-offset-4"
                >
                  <Sparkles className="h-3 w-3" />
                  <span>Calculate Fit</span>
                </button>
              </div>

              <div className="grid grid-cols-5 gap-2">
                {(['S', 'M', 'L', 'XL', 'XXL'] as GarmentSize[]).map((sz) => {
                  const qty = activeItem.inventory[sz] ?? 0;
                  const active = currentSize === sz;
                  return (
                    <button
                      key={sz}
                      type="button"
                      disabled={qty === 0}
                      onClick={() => {
                        setEngaged(true);
                        setSelectedSizes((prev) => ({ ...prev, [activeItem.id]: sz }));
                      }}
                      className={`h-10 border text-xs font-semibold transition-colors ${
                        qty === 0
                          ? 'border-zinc-800/60 text-zinc-600 line-through cursor-not-allowed'
                          : active
                          ? 'border-[#d4af37] bg-[#d4af37] text-[#09090b]'
                          : 'border-zinc-800 bg-zinc-900/60 text-zinc-200 hover:border-zinc-600'
                      }`}
                    >
                      {sz}
                    </button>
                  );
                })}
              </div>
              <p className="font-mono-tabular text-[11px] text-zinc-500">
                {stockForSize > 0
                  ? `${stockForSize} units ready · bKash, Nagad, Upay & Bank supported`
                  : 'Select an available size'}
              </p>
            </div>
          </div>

          <div className="mt-8 space-y-2.5 border-t border-zinc-800 pt-5">
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={stockForSize === 0}
                onClick={() => {
                  setEngaged(true);
                  onAddToCart(activeItem, currentSize);
                }}
                className="flex h-12 items-center justify-center gap-2 border border-zinc-700 bg-zinc-900 px-3 text-xs font-semibold tracking-wider text-white uppercase transition-colors hover:border-[#d4af37] hover:text-[#d4af37] disabled:opacity-40 whitespace-nowrap"
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                <span>Add to Cart</span>
              </button>

              <button
                type="button"
                disabled={stockForSize === 0}
                onClick={() => {
                  setEngaged(true);
                  onBuyNow(activeItem, currentSize);
                }}
                className="relative btn-shine overflow-hidden flex h-12 items-center justify-center gap-2 bg-[#d4af37] px-3 text-xs font-semibold tracking-wider text-[#09090b] uppercase transition-colors hover:bg-[#f4f4f0] disabled:opacity-40 whitespace-nowrap"
              >
                <Zap className="h-3.5 w-3.5" />
                <span>Buy Now</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setEngaged(true);
                setZoomOpen(true);
              }}
              className="flex h-10 w-full items-center justify-center gap-2 border border-zinc-800 bg-transparent px-4 text-xs font-medium text-zinc-300 transition-colors hover:border-zinc-600 hover:text-white"
            >
              <Maximize2 className="h-3.5 w-3.5 text-[#d4af37]" />
              <span>Zoom Look Details</span>
            </button>
          </div>
        </div>
      </div>

      {/* Lightbox Modal */}
      {zoomOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`View winter look: ${activeItem.name}`}
        >
          <div
            className="fixed inset-0 bg-black/85 backdrop-blur-sm"
            onClick={() => setZoomOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-3xl border border-zinc-800 bg-[#0d0d10] p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <button
              type="button"
              onClick={() => setZoomOpen(false)}
              aria-label="Close look view"
              className="absolute top-4 right-4 flex h-10 w-10 items-center justify-center border border-zinc-800 text-zinc-300 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="md:col-span-6 aspect-square overflow-hidden border border-zinc-800 bg-zinc-950">
              <img
                src={activeItem.image}
                alt={activeItem.name}
                className="h-full w-full object-cover"
              />
            </div>

            <div className="md:col-span-6 space-y-5">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-sm bg-white p-1 shrink-0">
                  <img
                    src="./assets/aistudio/image_e49812c9.png"
                    alt="HEAVEN ONE"
                    className="h-full w-full object-contain"
                  />
                </span>
                <div>
                  <p className="font-mono-tabular text-[11px] text-zinc-400 uppercase">
                    Winter Collection · {activeItem.sku}
                  </p>
                  <h3 className="font-display text-2xl font-semibold text-white">
                    {activeItem.name}
                  </h3>
                </div>
              </div>

              <p className="text-xs text-zinc-400 leading-relaxed">
                {activeItem.subtitle} · {activeItem.fabric}
              </p>

              <div className="border-t border-zinc-800 pt-4 flex items-baseline justify-between">
                <span className="text-xs text-zinc-400">Size {currentSize}</span>
                <span className="font-mono-tabular text-2xl font-semibold text-[#d4af37]">
                  ৳{activeItem.priceBdt.toLocaleString('en-US')}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={stockForSize === 0}
                  onClick={() => {
                    onAddToCart(activeItem, currentSize);
                    setZoomOpen(false);
                  }}
                  className="flex h-12 items-center justify-center gap-2 border border-zinc-700 bg-zinc-900 text-xs font-semibold uppercase tracking-wider text-white hover:border-[#d4af37]"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add to Cart</span>
                </button>
                <button
                  type="button"
                  disabled={stockForSize === 0}
                  onClick={() => {
                    setZoomOpen(false);
                    onBuyNow(activeItem, currentSize);
                  }}
                  className="flex h-12 items-center justify-center gap-2 bg-[#d4af37] text-xs font-semibold uppercase tracking-wider text-[#09090b] hover:bg-[#f4f4f0]"
                >
                  <Zap className="h-4 w-4" />
                  <span>Buy Now</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
