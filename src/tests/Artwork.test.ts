import { describe, expect, it } from 'vitest';
import { resolveArtworkUrl } from '../presentation/artwork';

describe('artwork URL resolution', () => {
  it('prefixes root-relative artwork with the GitHub Pages base path', () => {
    expect(resolveArtworkUrl('/artwork/lantern.svg')).toBe(
      '/card-game-builder/artwork/lantern.svg',
    );
  });

  it('keeps relative and external artwork URLs unchanged', () => {
    expect(resolveArtworkUrl('artwork/lantern.svg')).toBe('artwork/lantern.svg');
    expect(resolveArtworkUrl('https://example.com/lantern.svg')).toBe(
      'https://example.com/lantern.svg',
    );
    expect(resolveArtworkUrl('//cdn.example.com/lantern.svg')).toBe(
      '//cdn.example.com/lantern.svg',
    );
    expect(resolveArtworkUrl('data:image/svg+xml;base64,AAAA')).toBe(
      'data:image/svg+xml;base64,AAAA',
    );
  });
});
