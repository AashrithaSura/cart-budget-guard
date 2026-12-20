import { useCallback, useEffect, useState } from 'react';

function readRoute() {
  if (typeof window === 'undefined') return 'shop';
  return /^#\/?cart(?:\?.*|\/.*)?$/i.test(window.location.hash) ? 'cart' : 'shop';
}

export function useHashRoute() {
  const [route, setRoute] = useState(readRoute);

  useEffect(() => {
    const sync = () => setRoute(readRoute());
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);

  const navigate = useCallback((next) => {
    const nextRoute = next === 'cart' ? 'cart' : 'shop';
    const targetHash = nextRoute === 'cart' ? '#/cart' : '#/shop';
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    setRoute(nextRoute);
    if (typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    }
  }, []);

  return { route, navigate };
}
