import { useEffect, useState } from 'react';
import { api, type CatalogResponse } from '../lib/api';
import { CATALOG_FALLBACK } from '../lib/catalogFallback';

export function useCatalog() {
  const [catalog, setCatalog] = useState<CatalogResponse>(CATALOG_FALLBACK);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    api
      .getCatalog()
      .then((data) => {
        if (!cancelled) setCatalog(data);
      })
      .catch(() => {
        if (!cancelled) setCatalog(CATALOG_FALLBACK);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return { catalog, loading };
}
