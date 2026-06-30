// Fix for sandboxed iframe read-only window.fetch getter
try {
  if (typeof window !== 'undefined' && 'fetch' in window) {
    const desc = Object.getOwnPropertyDescriptor(window, 'fetch') || Object.getOwnPropertyDescriptor(Object.getPrototypeOf(window), 'fetch');
    if (desc && (!desc.writable || !desc.set)) {
      const originalFetch = window.fetch;
      let currentFetch = originalFetch;
      try {
        Object.defineProperty(window, 'fetch', {
          get: () => currentFetch,
          set: (val) => { currentFetch = val; },
          configurable: true,
          enumerable: true
        });
      } catch (err) {
        try {
          const proto = Object.getPrototypeOf(window);
          if (proto) {
            Object.defineProperty(proto, 'fetch', {
              get: () => currentFetch,
              set: (val) => { currentFetch = val; },
              configurable: true,
              enumerable: true
            });
          }
        } catch (errProto) {
          console.warn("Could not patch fetch on proto:", errProto);
        }
      }
    }
  }
} catch (e) {
  console.error("Failed to make window.fetch writable:", e);
}

import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
