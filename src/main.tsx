import React, { Component, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

class RootErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, errorMessage: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected rendering error.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('HEAVEN ONE render error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#09090b] text-[#f4f4f0] flex items-center justify-center px-6">
          <div className="max-w-md w-full border border-zinc-800 bg-[#111114] p-6 text-center space-y-4">
            <img
              src="./assets/aistudio/image_e49812c9.png"
              alt="HEAVEN ONE"
              className="mx-auto h-14 w-14 rounded-sm bg-white p-1.5 object-contain"
            />
            <h1 className="font-display text-2xl tracking-wider uppercase text-white">
              HEAVEN ONE
            </h1>
            <p className="text-xs text-zinc-400">
              Something interrupted the storefront view ({this.state.errorMessage}).
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="h-10 px-5 bg-[#d4af37] text-xs font-semibold uppercase tracking-wider text-[#09090b]"
            >
              Reload Storefront
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <React.StrictMode>
      <RootErrorBoundary>
        <App />
      </RootErrorBoundary>
    </React.StrictMode>
  );
}
