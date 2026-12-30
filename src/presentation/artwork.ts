import { APPLICATION_BASE_PATH } from '../config';

export function resolveArtworkUrl(artworkUrl: string): string {
  if (!artworkUrl.startsWith('/') || artworkUrl.startsWith('//')) {
    return artworkUrl;
  }

  const basePath = APPLICATION_BASE_PATH.replace(/\/$/, '');
  return `${basePath}${artworkUrl}`;
}
