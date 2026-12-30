import { requireHexColor } from '../shared/DomainPrimitives';

export type ArtworkShape = 'rectangle' | 'arch' | 'circle';
export type TitleAlignment = 'left' | 'center';
export type TextDensity = 'compact' | 'comfortable';

export interface TemplateLayoutSnapshot {
  accentColor: string;
  artworkShape: ArtworkShape;
  titleAlignment: TitleAlignment;
  textDensity: TextDensity;
}

export class TemplateLayout {
  private constructor(private readonly state: TemplateLayoutSnapshot) {}

  static fromSnapshot(snapshot: TemplateLayoutSnapshot): TemplateLayout {
    return new TemplateLayout({
      accentColor: requireHexColor(snapshot.accentColor),
      artworkShape: snapshot.artworkShape,
      titleAlignment: snapshot.titleAlignment,
      textDensity: snapshot.textDensity,
    });
  }

  get accentColor(): string {
    return this.state.accentColor;
  }

  get artworkShape(): ArtworkShape {
    return this.state.artworkShape;
  }

  get titleAlignment(): TitleAlignment {
    return this.state.titleAlignment;
  }

  get textDensity(): TextDensity {
    return this.state.textDensity;
  }

  toSnapshot(): TemplateLayoutSnapshot {
    return { ...this.state };
  }
}
