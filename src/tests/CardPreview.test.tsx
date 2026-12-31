import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CardFieldEditor } from '../presentation/components/CardFieldEditor';
import { CardPreview } from '../presentation/components/CardPreview';
import { createTestTemplateSnapshot } from './TestFactories';

describe('card presentation components', () => {
  it('renders card content, faction, artwork, and template accent', () => {
    const templateVersion = createTestTemplateSnapshot().versions[0];
    const markup = renderToStaticMarkup(
      <CardPreview
        name="Lantern of the Deep"
        cardType="Asset"
        fieldValues={{
          faction: 'Seeker',
          cost: '3',
          artwork: '/artwork/lantern.svg',
          rules: 'Draw a card.',
        }}
        templateVersion={templateVersion}
        size="large"
      />,
    );

    expect(markup).toContain('Lantern of the Deep');
    expect(markup).toContain('Draw a card.');
    expect(markup).toContain('Seeker');
    expect(markup).toContain('src="/card-game-builder/artwork/lantern.svg"');
    expect(markup).toContain('#635bdf');
  });

  it('renders layout choices and an artwork placeholder', () => {
    const templateVersion = createTestTemplateSnapshot().versions[0];
    const markup = renderToStaticMarkup(
      <CardPreview
        name="Sample"
        cardType="Asset"
        fieldValues={{ faction: 'Neutral', cost: '1', artwork: '', rules: '' }}
        templateVersion={{
          ...templateVersion,
          layout: {
            ...templateVersion.layout,
            artworkShape: 'arch',
            titleAlignment: 'center',
          },
        }}
      />,
    );

    expect(markup).toContain('card-preview--arch');
    expect(markup).toContain('data-title-alignment="center"');
    expect(markup).toContain('Artwork');
  });

  it('renders template-driven select inputs', () => {
    const factionField = createTestTemplateSnapshot().versions[0].fields[0];
    const markup = renderToStaticMarkup(
      <CardFieldEditor field={factionField} value="Seeker" onChange={() => undefined} />,
    );

    expect(markup).toContain('<select');
    expect(markup).toContain('value="Seeker"');
    expect(markup).toContain('Guardian');
  });
});
