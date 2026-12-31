import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { CardforgeApplication } from '../application/ApplicationContract';
import type { WorkspaceDto } from '../application/WorkspaceDto';
import { CreateCardDialog } from '../presentation/components/CreateCardDialog';
import { StudioContext, type StudioContextValue } from '../presentation/StudioContext';
import {
  createTestCollectionSnapshot,
  createTestTemplateSnapshot,
} from './TestFactories';

describe('CreateCardDialog', () => {
  it('renders dynamic fields and a live preview before creation', () => {
    const workspace: WorkspaceDto = {
      collections: [createTestCollectionSnapshot()],
      templates: [createTestTemplateSnapshot()],
      cards: [],
    };
    const studioContext: StudioContextValue = {
      application: {} as CardforgeApplication,
      workspace,
      refreshWorkspace: async () => undefined,
      showToast: () => undefined,
      navigate: () => undefined,
      openCreateCard: () => undefined,
    };

    const markup = renderToStaticMarkup(
      <StudioContext.Provider value={studioContext}>
        <CreateCardDialog onClose={() => undefined} />
      </StudioContext.Provider>,
    );

    expect(markup).toContain('modal--wide');
    expect(markup).toContain('Live preview');
    expect(markup).toContain('Untitled card');
    expect(markup).toContain('Faction');
    expect(markup).toContain('Rules');
    expect(markup).toContain('Nothing is saved until you select Create card.');
  });
});
