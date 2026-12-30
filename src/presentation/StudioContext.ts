import { createContext, useContext } from 'react';
import type { CardforgeApplication } from '../application/ApplicationContract';
import type { WorkspaceDto } from '../application/WorkspaceDto';
import type { AppRoute } from './navigation';

export type ToastTone = 'success' | 'error' | 'information';

export interface StudioContextValue {
  application: CardforgeApplication;
  workspace: WorkspaceDto;
  refreshWorkspace: () => Promise<void>;
  showToast: (message: string, tone?: ToastTone) => void;
  navigate: (route: AppRoute) => void;
  openCreateCard: (templateId?: string) => void;
}

export const StudioContext = createContext<StudioContextValue | null>(null);

export function useStudio(): StudioContextValue {
  const studioContext = useContext(StudioContext);

  if (!studioContext) {
    throw new Error('useStudio must be used inside the Cardforge studio.');
  }

  return studioContext;
}
