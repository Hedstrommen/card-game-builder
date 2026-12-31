import type { CSSProperties } from 'react';
import type { CardFieldValues } from '../../domain/cards/Card';
import type { CardType } from '../../domain/templates/CardType';
import type { TemplateFieldSnapshot } from '../../domain/templates/TemplateField';
import type { TemplateVersionSnapshot } from '../../domain/templates/TemplateVersion';
import { resolveArtworkUrl } from '../artwork';
import { getFactionColor } from '../formatters';
import { Icon } from './Icon';

interface CardPreviewProps {
  name: string;
  cardType: CardType;
  fieldValues: Readonly<CardFieldValues>;
  templateVersion: TemplateVersionSnapshot;
  size?: 'thumbnail' | 'medium' | 'large';
}

export function CardPreview({
  name,
  cardType,
  fieldValues,
  templateVersion,
  size = 'medium',
}: CardPreviewProps) {
  const { fields, layout } = templateVersion;
  const getFieldValue = (field: TemplateFieldSnapshot) => fieldValues[field.key] ?? '';
  const faction = fields.find((field) => field.key === 'faction');
  const subtitle = fields.find((field) => field.key === 'subtitle');
  const artworkField = fields.find(
    (field) => field.placement === 'artwork' && field.type === 'image',
  );
  const artworkUrl = artworkField ? getFieldValue(artworkField) : '';
  const headerFields = fields.filter(
    (field) =>
      field.placement === 'header' &&
      field.key !== 'faction' &&
      field.key !== 'subtitle' &&
      field.type !== 'image',
  );
  const bodyFields = fields.filter((field) => field.placement === 'body');
  const footerFields = fields.filter((field) => field.placement === 'footer');
  const previewStyle = {
    '--card-accent': layout.accentColor,
    '--faction-color': getFactionColor(faction ? getFieldValue(faction) : undefined),
  } as CSSProperties;

  return (
    <article
      className={`card-preview card-preview--${size} card-preview--${layout.artworkShape} card-preview--${layout.textDensity}`}
      style={previewStyle}
      data-title-alignment={layout.titleAlignment}
    >
      <div className="card-preview__accent" />
      <header className="card-preview__header">
        <div className="card-preview__heading">
          <span className="card-preview__type">{cardType}</span>
          <h3>{name || 'Untitled card'}</h3>
          {subtitle && getFieldValue(subtitle) && (
            <p>{getFieldValue(subtitle)}</p>
          )}
        </div>
        {headerFields.length > 0 && (
          <div className="card-preview__stats">
            {headerFields.map((field) => (
              <div className="card-preview__stat" key={field.id}>
                <span>{field.label}</span>
                <strong>{getFieldValue(field) || '—'}</strong>
              </div>
            ))}
          </div>
        )}
      </header>
      <div className="card-preview__faction">
        <span />
        {faction ? getFieldValue(faction) || 'Unaligned' : cardType}
        <span />
      </div>
      <div className="card-preview__artwork">
        {artworkUrl ? (
          <img src={resolveArtworkUrl(artworkUrl)} alt="" />
        ) : (
          <div className="card-preview__artwork-placeholder">
            <Icon name="image" size={26} />
            <span>Artwork</span>
          </div>
        )}
      </div>
      <div className="card-preview__body">
        {bodyFields.map((field) => {
          const value = getFieldValue(field);

          if (field.key === 'flavor') {
            return value ? (
              <p className="card-preview__flavor" key={field.id}>{value}</p>
            ) : null;
          }

          if (field.key === 'rules') {
            return value ? (
              <p className="card-preview__rules" key={field.id}>{value}</p>
            ) : null;
          }

          return (
            <div className="card-preview__body-field" key={field.id}>
              <strong>{field.label}</strong>
              <span>{value || '—'}</span>
            </div>
          );
        })}
        {bodyFields.length === 0 && (
          <p className="card-preview__rules">Add body fields to tell your card’s story.</p>
        )}
      </div>
      <footer className="card-preview__footer">
        <span>{cardType}</span>
        <div>
          {footerFields.map((field) => (
            <span key={field.id}>{getFieldValue(field)}</span>
          ))}
        </div>
      </footer>
    </article>
  );
}
