import React from 'react';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import type { CartItem, GarmentSize, Product } from '../types';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  products: Product[];
  onClose: () => void;
  onUpdateQty: (productId: string, size: GarmentSize, delta: number) => void;
  onRemoveItem: (productId: string, size: GarmentSize) => void;
  onProceedToCheckout: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  items,
  products,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onProceedToCheckout,
}) => {
  if (!open) return null;

  const resolved = items
    .map((item) => {
      const product = products.find((p) => p.id === item.productId);
      return product ? { ...item, product } : null;
    })
    .filter((entry): entry is CartItem & { product: Product } => Boolean(entry));

  const subtotal = resolved.reduce((acc, r) => acc + r.product.priceBdt * r.quantity, 0);
  const freeShippingThreshold = 3500;
  const remainingForFree = Math.max(0, freeShippingThreshold - subtotal);

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping Cart">
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-zinc-800 bg-[#0d0d10]">
        <div className="flex items-center justify-between border-b border-zinc-800 px-6 py-5">
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-sm bg-white p-0.5 shrink-0">
              <img
                src="./assets/aistudio/image_e49812c9.png"
                alt="HEAVEN ONE"
                className="h-full w-full object-contain"
              />
            </span>
            <h2 className="font-display text-xl font-medium tracking-wide text-white">
              Your Shopping Cart
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cart"
            className="flex h-10 w-10 items-center justify-center border border-zinc-800 text-zinc-400 hover:border-zinc-600 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Free Shipping Bar */}
        <div className="border-b border-zinc-800/80 bg-[#111114] px-6 py-3">
          <p className="text-xs text-zinc-300">
            {remainingForFree === 0
              ? 'Complimentary nationwide courier unlocked.'
              : `Add ৳${remainingForFree.toLocaleString('en-US')} more for free nationwide delivery.`}
          </p>
          <div className="mt-2 h-1 w-full bg-zinc-800 overflow-hidden">
            <div
              className="h-full bg-[#d4af37] transition-all duration-500"
              style={{ width: `${Math.min(100, (subtotal / freeShippingThreshold) * 100)}%` }}
            />
          </div>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {resolved.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center py-12 space-y-3">
              <ShoppingBag className="h-10 w-10 text-zinc-700" />
              <p className="text-sm font-medium text-zinc-300">Your cart is empty</p>
              <p className="text-xs text-zinc-500 max-w-xs">
                Explore the Winter Collection and signature tees, choose a size, and tap Add to Cart
                or Buy Now.
              </p>
            </div>
          ) : (
            resolved.map(({ product, size, quantity }) => {
              const maxStock = product.inventory[size] ?? 0;
              return (
                <div
                  key={`${product.id}-${size}`}
                  className="flex gap-4 border-b border-zinc-800/70 pb-5"
                >
                  <img
                    src={product.image}
                    alt={product.name}
                    className="h-24 w-18 object-cover border border-zinc-800 shrink-0"
                  />
                  <div className="flex flex-1 flex-col justify-between min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[11px] text-zinc-400">
                          Size {size} · {product.colorName}
                        </p>
                        <h3 className="text-sm font-medium text-white truncate">{product.name}</h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(product.id, size)}
                        aria-label={`Remove ${product.name}`}
                        className="text-zinc-500 hover:text-rose-400 p-1"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <div className="flex items-center border border-zinc-800 bg-zinc-950">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(product.id, size, -1)}
                          aria-label="Decrease quantity"
                          className="flex h-8 w-8 items-center justify-center text-zinc-300 hover:text-white"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-8 text-center font-mono-tabular text-xs text-white">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          disabled={quantity >= maxStock}
                          onClick={() => onUpdateQty(product.id, size, 1)}
                          aria-label="Increase quantity"
                          className="flex h-8 w-8 items-center justify-center text-zinc-300 hover:text-white disabled:opacity-35"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>

                      <span className="font-mono-tabular text-sm font-semibold text-[#d4af37]">
                        ৳{(product.priceBdt * quantity).toLocaleString('en-US')}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-zinc-800 bg-[#111114] p-6 space-y-4">
          <div className="flex items-baseline justify-between">
            <span className="text-xs text-zinc-400">bKash · Nagad · Upay · Bank · COD</span>
            <span className="font-mono-tabular text-xl font-semibold text-white">
              ৳{subtotal.toLocaleString('en-US')}
            </span>
          </div>
          <button
            type="button"
            disabled={resolved.length === 0}
            onClick={onProceedToCheckout}
            className="relative btn-shine overflow-hidden flex h-12 w-full items-center justify-center gap-2 bg-[#d4af37] px-5 text-xs font-semibold tracking-wider text-[#09090b] uppercase transition-colors hover:bg-[#f4f4f0] disabled:opacity-40"
          >
            <span>Order Now</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </aside>
    </div>
  );
};
