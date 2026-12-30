import { useEffect, useState } from 'react';

export type AppRoute =
  | { page: 'overview' }
  | { page: 'cards'; search?: string }
  | { page: 'card-editor'; cardId: string }
  | { page: 'collections'; collectionId?: string }
  | { page: 'templates' }
  | { page: 'template-editor'; templateId: string }
  | { page: 'settings' };

export function parseRouteHash(hash: string): AppRoute {
  const routeParts = hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  const [page, entityId, search] = routeParts;

  if (page === 'cards') {
    return { page: 'cards', search: search ? decodeURIComponent(search) : undefined };
  }

  if (page === 'card-editor' && entityId) {
    return { page: 'card-editor', cardId: entityId };
  }

  if (page === 'collections') {
    return { page: 'collections', collectionId: entityId };
  }

  if (page === 'templates') {
    return { page: 'templates' };
  }

  if (page === 'template-editor' && entityId) {
    return { page: 'template-editor', templateId: entityId };
  }

  if (page === 'settings') {
    return { page: 'settings' };
  }

  return { page: 'overview' };
}

export function buildRouteHash(route: AppRoute): string {
  switch (route.page) {
    case 'overview':
      return '#/overview';
    case 'cards':
      return `#/cards${route.search ? `/${encodeURIComponent(route.search)}` : ''}`;
    case 'card-editor':
      return `#/card-editor/${route.cardId}`;
    case 'collections':
      return `#/collections${route.collectionId ? `/${route.collectionId}` : ''}`;
    case 'templates':
      return '#/templates';
    case 'template-editor':
      return `#/template-editor/${route.templateId}`;
    case 'settings':
      return '#/settings';
  }
}

export function useHashRoute(): {
  route: AppRoute;
  navigate: (route: AppRoute) => void;
} {
  const [route, setRoute] = useState<AppRoute>(() =>
    parseRouteHash(window.location.hash),
  );

  useEffect(() => {
    const handleHashChange = () => setRoute(parseRouteHash(window.location.hash));
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const navigate = (nextRoute: AppRoute) => {
    const nextHash = buildRouteHash(nextRoute);

    if (window.location.hash === nextHash) {
      setRoute(nextRoute);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    window.location.hash = nextHash;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return { route, navigate };
}
