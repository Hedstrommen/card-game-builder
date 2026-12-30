import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { CardforgeApplication } from './application/ApplicationContract';
import type { WorkspaceDto } from './application/WorkspaceDto';
import { Brand } from './presentation/components/Brand';
import { CreateCardDialog } from './presentation/components/CreateCardDialog';
import { Icon, type IconName } from './presentation/components/Icon';
import { CardsPage } from './presentation/pages/CardsPage';
import { CardEditorPage } from './presentation/pages/CardEditorPage';
import { CollectionsPage } from './presentation/pages/CollectionsPage';
import { OverviewPage } from './presentation/pages/OverviewPage';
import { SettingsPage } from './presentation/pages/SettingsPage';
import { TemplateEditorPage } from './presentation/pages/TemplateEditorPage';
import { TemplatesPage } from './presentation/pages/TemplatesPage';
import { useHashRoute, type AppRoute } from './presentation/navigation';
import { StudioContext, type ToastTone } from './presentation/StudioContext';

interface AppProps {
  application: CardforgeApplication;
}

interface ToastState {
  message: string;
  tone: ToastTone;
}

const NAVIGATION_ITEMS: { label: string; icon: IconName; route: AppRoute; page: string }[] = [
  { label: 'Overview', icon: 'overview', route: { page: 'overview' }, page: 'overview' },
  { label: 'Card library', icon: 'cards', route: { page: 'cards' }, page: 'cards' },
  { label: 'Collections', icon: 'collections', route: { page: 'collections' }, page: 'collections' },
  { label: 'Templates', icon: 'templates', route: { page: 'templates' }, page: 'templates' },
];

const ROUTE_TITLES: Record<AppRoute['page'], string> = {
  overview: 'Overview',
  cards: 'Card library',
  'card-editor': 'Card editor',
  collections: 'Collections',
  templates: 'Templates',
  'template-editor': 'Template editor',
  settings: 'Settings',
};

export default function App({ application }: AppProps) {
  const { route, navigate } = useHashRoute();
  const [workspace, setWorkspace] = useState<WorkspaceDto | null>(null);
  const [loadError, setLoadError] = useState('');
  const [toast, setToast] = useState<ToastState | null>(null);
  const [createCardState, setCreateCardState] = useState<{
    isOpen: boolean;
    templateId?: string;
  }>({ isOpen: false });
  const [isMobileNavigationOpen, setIsMobileNavigationOpen] = useState(false);
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');

  const refreshWorkspace = useCallback(async () => {
    try {
      const nextWorkspace = await application.getWorkspace();
      setWorkspace(nextWorkspace);
      setLoadError('');
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'The workspace could not be loaded.');
      throw error;
    }
  }, [application]);

  useEffect(() => {
    refreshWorkspace().catch(() => undefined);
  }, [refreshWorkspace]);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  useEffect(() => {
    setIsMobileNavigationOpen(false);
    if (route.page === 'cards') {
      setGlobalSearchQuery(route.search ?? '');
    }
  }, [route]);

  const showToast = useCallback((message: string, tone: ToastTone = 'success') => {
    setToast({ message, tone });
  }, []);

  const openCreateCard = useCallback((templateId?: string) => {
    setCreateCardState({ isOpen: true, templateId });
  }, []);

  const handleGlobalSearch = (formEvent: FormEvent) => {
    formEvent.preventDefault();
    navigate({ page: 'cards', search: globalSearchQuery.trim() || undefined });
  };

  const isNavigationItemActive = (page: string) => {
    if (page === 'cards') {
      return route.page === 'cards' || route.page === 'card-editor';
    }

    if (page === 'templates') {
      return route.page === 'templates' || route.page === 'template-editor';
    }

    return route.page === page;
  };

  const renderPage = () => {
    switch (route.page) {
      case 'overview':
        return <OverviewPage />;
      case 'cards':
        return <CardsPage initialSearch={route.search} />;
      case 'card-editor':
        return <CardEditorPage cardId={route.cardId} />;
      case 'collections':
        return <CollectionsPage collectionId={route.collectionId} />;
      case 'templates':
        return <TemplatesPage />;
      case 'template-editor':
        return <TemplateEditorPage templateId={route.templateId} />;
      case 'settings':
        return <SettingsPage />;
    }
  };

  if (loadError && !workspace) {
    return (
      <main className="startup-screen">
        <Brand />
        <div className="startup-screen__message">
          <Icon name="alert" size={28} />
          <h1>We couldn’t open your workspace</h1>
          <p>{loadError}</p>
          <button className="button button--primary" onClick={() => refreshWorkspace().catch(() => undefined)}>Try again</button>
        </div>
      </main>
    );
  }

  if (!workspace) {
    return (
      <main className="startup-screen">
        <Brand />
        <div className="loading-indicator"><span /><span /><span /></div>
        <p>Opening your design studio…</p>
      </main>
    );
  }

  return (
    <StudioContext.Provider
      value={{
        application,
        workspace,
        refreshWorkspace,
        showToast,
        navigate,
        openCreateCard,
      }}
    >
      <div className="app-shell">
        {isMobileNavigationOpen && (
          <button
            className="mobile-navigation-backdrop"
            onClick={() => setIsMobileNavigationOpen(false)}
            aria-label="Close navigation"
          />
        )}
        <aside className={`app-sidebar ${isMobileNavigationOpen ? 'is-open' : ''}`}>
          <div className="app-sidebar__brand"><Brand /></div>
          <button className="app-sidebar__create" onClick={() => openCreateCard()}>
            <Icon name="plus" size={18} /> Create new card
          </button>
          <nav className="app-sidebar__navigation" aria-label="Main navigation">
            <span className="navigation-label">WORKSPACE</span>
            {NAVIGATION_ITEMS.map((navigationItem) => (
              <button
                key={navigationItem.label}
                className={isNavigationItemActive(navigationItem.page) ? 'is-active' : ''}
                onClick={() => navigate(navigationItem.route)}
              >
                <Icon name={navigationItem.icon} size={19} />
                <span>{navigationItem.label}</span>
                {navigationItem.page === 'cards' && <small>{workspace.cards.length}</small>}
                {navigationItem.page === 'templates' && <small>{workspace.templates.length}</small>}
              </button>
            ))}
          </nav>
          <div className="app-sidebar__footer">
            <div className="local-workspace-badge"><span /> LOCAL WORKSPACE</div>
            <button
              className={route.page === 'settings' ? 'is-active' : ''}
              onClick={() => navigate({ page: 'settings' })}
            >
              <Icon name="settings" size={19} /> Settings & backup
            </button>
            <p>Cardforge v0.1<br />Your ideas stay in this browser.</p>
          </div>
        </aside>

        <div className="app-workspace">
          <header className="app-topbar">
            <div className="app-topbar__title">
              <button className="icon-button mobile-menu-button" onClick={() => setIsMobileNavigationOpen(true)} aria-label="Open navigation"><Icon name="list" size={21} /></button>
              <span>{ROUTE_TITLES[route.page]}</span>
            </div>
            <form className="global-search" onSubmit={handleGlobalSearch}>
              <Icon name="search" size={18} />
              <input
                value={globalSearchQuery}
                onChange={(changeEvent) => setGlobalSearchQuery(changeEvent.target.value)}
                placeholder="Search your cards…"
                aria-label="Search all cards"
              />
              <kbd>↵</kbd>
            </form>
            <button className="button button--primary button--small topbar-create-button" onClick={() => openCreateCard()}>
              <Icon name="plus" size={16} /> New card
            </button>
          </header>

          <main className="app-main">{renderPage()}</main>
        </div>

        <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
          {NAVIGATION_ITEMS.map((navigationItem) => (
            <button
              key={navigationItem.label}
              className={isNavigationItemActive(navigationItem.page) ? 'is-active' : ''}
              onClick={() => navigate(navigationItem.route)}
            >
              <Icon name={navigationItem.icon} size={20} />
              <span>{navigationItem.label === 'Card library' ? 'Cards' : navigationItem.label}</span>
            </button>
          ))}
          <button className="mobile-bottom-nav__create" onClick={() => openCreateCard()} aria-label="Create new card">
            <span><Icon name="plus" size={23} /></span>
            <small>Create</small>
          </button>
        </nav>

        {createCardState.isOpen && (
          <CreateCardDialog
            initialTemplateId={createCardState.templateId}
            onClose={() => setCreateCardState({ isOpen: false })}
          />
        )}

        {toast && (
          <div className={`toast toast--${toast.tone}`} role="status">
            <Icon name={toast.tone === 'success' ? 'check' : toast.tone === 'error' ? 'alert' : 'info'} size={19} />
            <span>{toast.message}</span>
            <button onClick={() => setToast(null)} aria-label="Dismiss notification"><Icon name="close" size={16} /></button>
          </div>
        )}
      </div>
    </StudioContext.Provider>
  );
}
