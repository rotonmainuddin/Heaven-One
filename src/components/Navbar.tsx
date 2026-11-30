import React from 'react';
import { ShieldCheck, ShoppingBag } from 'lucide-react';
import type { UserAccount } from '../types';

interface NavbarProps {
  cartCount: number;
  user: UserAccount | null;
  activeView: 'store' | 'admin';
  onNavigateView: (view: 'store' | 'admin') => void;
  onOpenCart: () => void;
  onOpenAdminAccess: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  cartCount,
  user,
  activeView,
  onNavigateView,
  onOpenCart,
  onOpenAdminAccess,
}) => {
  const scrollToSection = (id: string) => {
    if (activeView !== 'store') {
      onNavigateView('store');
      setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
      return;
    }
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-40 h-18 border-b border-zinc-800/80 bg-[#09090b]/95 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-8 px-4 sm:px-8">
        {/* Zone 1: Brand Logo & Wordmark */}
        <button
          type="button"
          onClick={() => onNavigateView('store')}
          className="flex items-center gap-3 text-left whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#d4af37] focus-visible:outline-offset-4"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-sm bg-white p-1 shrink-0">
            <img
              src="./assets/aistudio/image_e49812c9.png"
              alt="HEAVEN ONE"
              className="h-full w-full object-contain"
            />
          </span>
          <span className="font-display text-xl font-semibold tracking-[0.14em] text-[#f4f4f0] uppercase">
            HEAVEN ONE
          </span>
        </button>

        {/* Zone 2: Concise Navigation Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-400"
        >
          <button
            type="button"
            onClick={() => scrollToSection('winter-collection')}
            className="py-2 transition-colors hover:text-[#f4f4f0] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
          >
            Winter Collection
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('catalog-grid')}
            className="py-2 transition-colors hover:text-[#f4f4f0] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
          >
            Drops
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('fit-engine')}
            className="py-2 transition-colors hover:text-[#f4f4f0] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
          >
            Fit Engine
          </button>
          <button
            type="button"
            onClick={() => {
              if (user?.role === 'admin') {
                onNavigateView(activeView === 'admin' ? 'store' : 'admin');
              } else {
                onOpenAdminAccess();
              }
            }}
            className={`flex items-center gap-1.5 py-2 transition-colors hover:text-[#d4af37] whitespace-nowrap shrink-0 ${
              activeView === 'admin' ? 'text-[#d4af37] underline underline-offset-4' : ''
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>{user?.role === 'admin' ? 'Admin Console' : 'Admin'}</span>
          </button>
        </nav>

        {/* Zone 3: Primary Bag Action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`Open shopping cart with ${cartCount} items`}
            className="relative btn-shine overflow-hidden flex h-10 items-center gap-2 bg-[#f4f4f0] px-4 text-xs font-semibold tracking-wide text-[#09090b] transition-colors hover:bg-[#d4af37] whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>Cart</span>
            <span className="font-mono-tabular text-[11px]">({cartCount})</span>
          </button>
        </div>
      </div>
    </header>
  );
};
