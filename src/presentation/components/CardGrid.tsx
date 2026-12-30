import type { CardSnapshot } from '../../domain/cards/Card';
import type { CardTemplateSnapshot } from '../../domain/templates/CardTemplate';
import { formatShortDate } from '../formatters';
import { CardPreview } from './CardPreview';
import { EmptyState } from './EmptyState';
import { Icon } from './Icon';

interface CardGridProps {
  cards: CardSnapshot[];
  templates: CardTemplateSnapshot[];
  onSelectCard: (cardId: string) => void;
  emptyTitle?: string;
  emptyDescription?: string;
  layout?: 'grid' | 'list';
}

export function CardGrid({
  cards,
  templates,
  onSelectCard,
  emptyTitle = 'No cards found',
  emptyDescription = 'Try changing your filters or create a new card.',
  layout = 'grid',
}: CardGridProps) {
  if (cards.length === 0) {
    return (
      <EmptyState
        icon="cards"
        title={emptyTitle}
        description={emptyDescription}
      />
    );
  }

  return (
    <div className={`card-grid card-grid--${layout}`}>
      {cards.map((card) => {
        const template = templates.find((candidate) => candidate.id === card.templateId);

        if (!template) {
          return null;
        }

        const templateVersion =
          template.versions.find((version) => version.id === card.templateVersionId) ??
          template.versions.find((version) => version.id === template.currentVersionId)!;
        const currentVersion = template.versions.find(
          (version) => version.id === template.currentVersionId,
        )!;
        const isOutdated = card.templateVersionId !== template.currentVersionId;
        const faction = card.fieldValues.faction;

        return (
          <button
            className="card-tile"
            key={card.id}
            onClick={() => onSelectCard(card.id)}
            type="button"
          >
            <div className="card-tile__preview">
              <CardPreview
                name={card.name}
                cardType={card.cardType}
                fieldValues={card.fieldValues}
                templateVersion={templateVersion}
                size="thumbnail"
              />
              {isOutdated && (
                <span className="card-tile__badge card-tile__badge--warning">
                  Template v{currentVersion.versionNumber} available
                </span>
              )}
            </div>
            <div className="card-tile__info">
              <div>
                <h3>{card.name}</h3>
                <p>{template.name} · v{templateVersion.versionNumber}</p>
              </div>
              <span
                className="faction-dot"
                style={{ backgroundColor: `var(--faction-${faction?.toLowerCase() ?? 'neutral'}, #7b8494)` }}
                title={faction}
              />
              <div className="card-tile__meta">
                <span>{card.cardType}</span>
                <span><Icon name="clock" size={13} /> {formatShortDate(card.updatedAt)}</span>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
