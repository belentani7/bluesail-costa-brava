// main.tsx — Entry Point Estándar BELENTANI WebGL Experience
// Personalizar: bluesail-costa-brava, genesis,traicion,omega

import React from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import App from './App';
import './styles/globals.css';

// Performance monitoring global
declare global {
  interface Window {
    __PERFORMANCE__: {
      marks: Map<string, number>;
      measures: Map<string, number>;
    };
  }
}

if (typeof window !== 'undefined') {
  window.__PERFORMANCE__ = { marks: new Map(), measures: new Map() };
  performance.mark('app:start');
}

// Query Client para MCP/asset fetching
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 min
      gcTime: 1000 * 60 * 30,   // 30 min
      retry: 2,
      refetchOnWindowFocus: false,
    },
  },
});

// Error boundary global
class GlobalErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: Error | null }
> {
  state = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('GlobalErrorBoundary caught:', error, errorInfo);
    // Enviar a servicio de error tracking (Sentry, etc.)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          minHeight: '100vh', padding: '2rem', textAlign: 'center',
          fontFamily: 'system-ui, sans-serif', color: '#fff', background: '#0a0a0f'
        }}>
          <div>
            <h1 style={{ fontSize: '2rem', marginBottom: '1rem' }}>
              ⚠️ Error Crítico
            </h1>
            <p style={{ marginBottom: '1.5rem', maxWidth: '500px', margin: '0 auto 1.5rem' }}>
              {this.state.error?.message || 'Error desconocido'}
            </p>
            <button
              onClick={() => window.location.reload()}
              style={{
                padding: '0.75rem 1.5rem', fontSize: '1rem',
                background: '#00d4aa', color: '#0a0a0f', border: 'none',
                borderRadius: '4px', cursor: 'pointer'
              }}
            >
              Recargar Aplicación
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// App wrapper con providers
const Root = () => (
  <QueryClientProvider client={queryClient}>
    <GlobalErrorBoundary>
      <App />
    </GlobalErrorBoundary>
    {import.meta.env.DEV && <ReactQueryDevtools initialIsOpen={false} />}
  </QueryClientProvider>
);

// Hydration / Mount
if (import.meta.env.DEV) {
  // Hot Module Replacement
  if (import.meta.hot) {
    import.meta.hot.accept('./App', () => {
      // React Fast Refresh maneja esto automáticamente
    });
  }
}

const container = document.getElementById('root');
if (!container) {
  throw new Error('Root element #root not found');
}

createRoot(container).render(<Root />);

// Performance mark end
if (typeof window !== 'undefined') {
  performance.mark('app:mounted');
  performance.measure('app:init', 'app:start', 'app:mounted');
}