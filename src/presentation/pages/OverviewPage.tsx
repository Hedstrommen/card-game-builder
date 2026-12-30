import { CARD_TYPES } from '../../domain/templates/CardType';
import { getDescendantCollectionIds } from '../collectionUtils';
import { CardGrid } from '../components/CardGrid';
import { Icon, type IconName } from '../components/Icon';
import { PageHeader } from '../components/PageHeader';
import { formatShortDate } from '../formatters';
import { useStudio } from '../StudioContext';

export function OverviewPage() {
  const { workspace, navigate, openCreateCard } = useStudio();
  const totalTemplateVersions = workspace.templates.reduce(
    (versionCount, template) => versionCount + template.versions.length,
    0,
  );
  const outdatedCards = workspace.cards.filter((card) => {
    const template = workspace.templates.find((candidate) => candidate.id === card.templateId);
    return template && template.currentVersionId !== card.templateVersionId;
  });
  const recentCards = workspace.cards.slice(0, 3);
  const mostRecentlyUpdatedTemplate = [...workspace.templates].sort((firstTemplate, secondTemplate) =>
    secondTemplate.updatedAt.localeCompare(firstTemplate.updatedAt),
  )[0];
  const cardTypeCounts = CARD_TYPES.map((cardType) => ({
    cardType,
    count: workspace.cards.filter((card) => card.cardType === cardType).length,
  })).filter((cardTypeCount) => cardTypeCount.count > 0);
  const maximumCardTypeCount = Math.max(...cardTypeCounts.map((entry) => entry.count), 1);
  const collectionSummaries = workspace.collections
    .map((collection) => {
      const collectionGroupIds = getDescendantCollectionIds(workspace.collections, collection.id);
      const cardCount = new Set(
        workspace.collections
          .filter((candidate) => collectionGroupIds.has(candidate.id))
          .flatMap((candidate) => candidate.cardIds),
      ).size;
      return { collection, cardCount };
    })
    .sort((firstSummary, secondSummary) => secondSummary.cardCount - firstSummary.cardCount)
    .slice(0, 5);
  const currentCardsCount = workspace.cards.length - outdatedCards.length;
  const currentCardsPercentage = workspace.cards.length
    ? Math.round((currentCardsCount / workspace.cards.length) * 100)
    : 0;
  const statistics: { label: string; value: number; detail: string; icon: IconName; color: string }[] = [
    {
      label: 'Total cards',
      value: workspace.cards.length,
      detail: `${cardTypeCounts.length} card types in use`,
      icon: 'cards',
      color: '#635bdf',
    },
    {
      label: 'Collections',
      value: workspace.collections.length,
      detail: 'Flexible groups and hierarchies',
      icon: 'collections',
      color: '#2f80ed',
    },
    {
      label: 'Templates',
      value: workspace.templates.length,
      detail: `${totalTemplateVersions} saved versions`,
      icon: 'templates',
      color: '#d39a2d',
    },
    {
      label: 'Up to date',
      value: currentCardsCount,
      detail: outdatedCards.length ? `${outdatedCards.length} need attention` : 'All cards are current',
      icon: 'check',
      color: '#27876f',
    },
  ];

  return (
    <div className="page overview-page">
      <PageHeader
        eyebrow="Workspace overview"
        title="Your game, at a glance."
        description="Design, organize, and refine every card from one calm workspace."
        actions={
          <button className="button button--primary" onClick={() => openCreateCard()}>
            <Icon name="plus" size={18} /> New card
          </button>
        }
      />

      <section className="stats-grid" aria-label="Workspace statistics">
        {statistics.map((statistic) => (
          <article className="stat-card" key={statistic.label}>
            <span className="stat-card__icon" style={{ color: statistic.color, backgroundColor: `${statistic.color}14` }}>
              <Icon name={statistic.icon} size={22} />
            </span>
            <div>
              <span className="stat-card__label">{statistic.label}</span>
              <strong>{statistic.value}</strong>
              <p>{statistic.detail}</p>
            </div>
          </article>
        ))}
      </section>

      <div className="dashboard-grid">
        <section className="panel recent-cards-panel">
          <div className="panel__header">
            <div>
              <h2>Recently updated</h2>
              <p>Pick up where you left off.</p>
            </div>
            <button className="text-button" onClick={() => navigate({ page: 'cards' })}>
              View library <Icon name="chevronRight" size={16} />
            </button>
          </div>
          <CardGrid
            cards={recentCards}
            templates={workspace.templates}
            onSelectCard={(cardId) => navigate({ page: 'card-editor', cardId })}
            emptyTitle="Your next card starts here"
            emptyDescription="Create a card from one of your templates."
          />
        </section>

        <aside className="dashboard-sidebar">
          <section className="panel workspace-health-panel">
            <div className="panel__header">
              <div>
                <h2>Workspace health</h2>
                <p>Template versions across your cards.</p>
              </div>
              <span className="health-score">{currentCardsPercentage}%</span>
            </div>
            <div className="progress-track" aria-label={`${currentCardsPercentage}% of cards use current templates`}>
              <span style={{ width: `${currentCardsPercentage}%` }} />
            </div>
            <p className="workspace-health-panel__copy">
              {outdatedCards.length
                ? `${outdatedCards.length} ${outdatedCards.length === 1 ? 'card is' : 'cards are'} using an older template version.`
                : 'Every card uses its template’s current version.'}
            </p>
            {outdatedCards.length > 0 && (
              <button className="button button--secondary button--full" onClick={() => navigate({ page: 'cards' })}>
                Review outdated cards <Icon name="chevronRight" size={16} />
              </button>
            )}
          </section>

          <section className="panel collection-summary-panel">
            <div className="panel__header">
              <div>
                <h2>Collections</h2>
                <p>Your game, organized your way.</p>
              </div>
              <button className="icon-button" onClick={() => navigate({ page: 'collections' })} aria-label="Open collections">
                <Icon name="chevronRight" size={18} />
              </button>
            </div>
            <div className="collection-summary-list">
              {collectionSummaries.map(({ collection, cardCount }) => (
                <button
                  key={collection.id}
                  onClick={() => navigate({ page: 'collections', collectionId: collection.id })}
                >
                  <span className="collection-summary-list__icon" style={{ backgroundColor: `${collection.accentColor}18`, color: collection.accentColor }}>
                    <Icon name="folder" size={18} />
                  </span>
                  <span>
                    <strong>{collection.name}</strong>
                    <small>{cardCount} {cardCount === 1 ? 'card' : 'cards'}</small>
                  </span>
                  <Icon name="chevronRight" size={16} />
                </button>
              ))}
            </div>
          </section>
        </aside>
      </div>

      <div className="dashboard-bottom-grid">
        <section className="panel card-type-panel">
          <div className="panel__header">
            <div>
              <h2>Cards by type</h2>
              <p>A quick view of your game’s composition.</p>
            </div>
          </div>
          <div className="card-type-chart">
            {cardTypeCounts.map(({ cardType, count }) => (
              <div className="card-type-chart__row" key={cardType}>
                <span>{cardType}</span>
                <div className="card-type-chart__track">
                  <span style={{ width: `${(count / maximumCardTypeCount) * 100}%` }} />
                </div>
                <strong>{count}</strong>
              </div>
            ))}
          </div>
        </section>

        <section className="panel quick-actions-panel">
          <div className="panel__header">
            <div>
              <h2>Create something new</h2>
              <p>Shortcuts for your next design session.</p>
            </div>
            <Icon name="sparkles" size={22} />
          </div>
          <div className="quick-action-list">
            <button onClick={() => openCreateCard()}>
              <span><Icon name="cards" size={20} /></span>
              <span><strong>Design a card</strong><small>Start from any template</small></span>
              <Icon name="chevronRight" size={17} />
            </button>
            <button onClick={() => navigate({ page: 'templates' })}>
              <span><Icon name="templates" size={20} /></span>
              <span><strong>Shape a template</strong><small>Reuse your best layouts</small></span>
              <Icon name="chevronRight" size={17} />
            </button>
            <button onClick={() => navigate({ page: 'collections' })}>
              <span><Icon name="collections" size={20} /></span>
              <span><strong>Organize a collection</strong><small>Group cards your way</small></span>
              <Icon name="chevronRight" size={17} />
            </button>
          </div>
          <p className="quick-actions-panel__footnote">
            <Icon name="clock" size={14} /> Last template update {mostRecentlyUpdatedTemplate ? formatShortDate(mostRecentlyUpdatedTemplate.updatedAt) : '—'}
          </p>
        </section>
      </div>
    </div>
  );
}
