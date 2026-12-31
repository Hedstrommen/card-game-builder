import { describe, expect, it } from 'vitest';
import mainSource from '../main.tsx?raw';
import globalStyles from '../presentation/styles/global.css?raw';

describe('stylesheet architecture', () => {
  it('loads responsive overrides after all base styles', () => {
    const stylesheetImports = [...mainSource.matchAll(
      /import '\.\/presentation\/styles\/(.+\.css)';/g,
    )].map((match) => match[1]);

    expect(stylesheetImports).toEqual([
      'global.css',
      'card.css',
      'pages.css',
      'responsive.css',
    ]);
  });

  it('keeps base styles free of imports that change cascade order', () => {
    expect(globalStyles).not.toContain('@import');
  });
});
