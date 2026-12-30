import { useEffect, useMemo, useState } from 'react';
import { CARD_TYPES, type CardType } from '../../domain/templates/CardType';
import { getDescendantCollectionIds } from '../collectionUtils';
import { CardGrid } from '../components/CardGrid';
import { Icon } from '../components/Icon';
import { PageHeader } from '../components/PageHeader';
import { useStudio } from '../StudioContext';

interface CardsPageProps {
  initialSearch?: string;
}

export function CardsPage({ initialSearch = '' }: CardsPageProps) {
  const { workspace, navigate, openCreateCard } = useStudio();
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [cardTypeFilter, setCardTypeFilter] = useState<'All' | CardType>('All');
  const [factionFilter, setFactionFilter] = useState('All');
  const [collectionFilter, setCollectionFilter] = useState('All');
  const [sortOrder, setSortOrder] = useState<'recent' | 'name' | 'type'>('recent');
  const [layout, setLayout] = useState<'grid' | 'list'>('grid');

  useEffect(() => setSearchQuery(initialSearch), [initialSearch]);

  const availableFactions = useMemo(
    () => [...new Set(workspace.cards.map((card) => card.fieldValues.faction).filter(Boolean))].sort(),
    [workspace.cards],
  );
  const filteredCards = useMemo(() => {
    const normalizedSearchQuery = searchQuery.trim().toLowerCase();
    const collectionGroupIds = collectionFilter === 'All'
      ? null
      : getDescendantCollectionIds(workspace.collections, collectionFilter);
    const filtered = workspace.cards.filter((card) => {
      const template = workspace.templates.find((candidate) => candidate.id === card.templateId);
      const searchableText = [
        card.name,
        card.cardType,
        template?.name,
        ...Object.values(card.fieldValues),
      ].join(' ').toLowerCase();
      const belongsToCollection = !collectionGroupIds || workspace.collections.some(
        (collection) =>
          collectionGroupIds.has(collection.id) && collection.cardIds.includes(card.id),
      );

      return (
        (!normalizedSearchQuery || searchableText.includes(normalizedSearchQuery)) &&
        (cardTypeFilter === 'All' || card.cardType === cardTypeFilter) &&
        (factionFilter === 'All' || card.fieldValues.faction === factionFilter) &&
        belongsToCollection
      );
    });

    return filtered.sort((firstCard, secondCard) => {
      if (sortOrder === 'name') {
        return firstCard.name.localeCompare(secondCard.name);
      }

      if (sortOrder === 'type') {
        return firstCard.cardType.localeCompare(secondCard.cardType) ||
          firstCard.name.localeCompare(secondCard.name);
      }

      return secondCard.updatedAt.localeCompare(firstCard.updatedAt);
    });
  }, [workspace, searchQuery, cardTypeFilter, factionFilter, collectionFilter, sortOrder]);
  const hasActiveFilters =
    searchQuery || cardTypeFilter !== 'All' || factionFilter !== 'All' || collectionFilter !== 'All';

  const clearFilters = () => {
    setSearchQuery('');
    setCardTypeFilter('All');
    setFactionFilter('All');
    setCollectionFilter('All');
  };

  return (
    <div className="page cards-page">
      <PageHeader
        eyebrow="Card library"
        title="Every idea, in one place."
        description={`${workspace.cards.length} ${workspace.cards.length === 1 ? 'card' : 'cards'} across ${workspace.templates.length} templates.`}
        actions={
          <button className="button button--primary" onClick={() => openCreateCard()}>
            <Icon name="plus" size={18} /> New card
          </button>
        }
      />

      <section className="panel library-toolbar" aria-label="Card filters">
        <div className="library-search">
          <Icon name="search" size={19} />
          <input
            value={searchQuery}
            onChange={(changeEvent) => setSearchQuery(changeEvent.target.value)}
            placeholder="Search names, rules, factions…"
            aria-label="Search cards"
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery('')} aria-label="Clear search">
              <Icon name="close" size={16} />
            </button>
          )}
        </div>
        <div className="filter-row">
          <select value={cardTypeFilter} onChange={(changeEvent) => setCardTypeFilter(changeEvent.target.value as 'All' | CardType)} aria-label="Filter by card type">
            <option value="All">All types</option>
            {CARD_TYPES.map((cardType) => <option key={cardType} value={cardType}>{cardType}</option>)}
          </select>
          <select value={factionFilter} onChange={(changeEvent) => setFactionFilter(changeEvent.target.value)} aria-label="Filter by faction">
            <option value="All">All factions</option>
            {availableFactions.map((faction) => <option key={faction} value={faction}>{faction}</option>)}
          </select>
          <select value={collectionFilter} onChange={(changeEvent) => setCollectionFilter(changeEvent.target.value)} aria-label="Filter by collection">
            <option value="All">All collections</option>
            {workspace.collections.map((collection) => <option key={collection.id} value={collection.id}>{collection.name}</option>)}
          </select>
          <select value={sortOrder} onChange={(changeEvent) => setSortOrder(changeEvent.target.value as 'recent' | 'name' | 'type')} aria-label="Sort cards">
            <option value="recent">Recently updated</option>
            <option value="name">Name A–Z</option>
            <option value="type">Card type</option>
          </select>
          <div className="view-toggle" aria-label="Card layout">
            <button className={layout === 'grid' ? 'is-active' : ''} onClick={() => setLayout('grid')} aria-label="Grid view" aria-pressed={layout === 'grid'}><Icon name="grid" size={17} /></button>
            <button className={layout === 'list' ? 'is-active' : ''} onClick={() => setLayout('list')} aria-label="List view" aria-pressed={layout === 'list'}><Icon name="list" size={18} /></button>
          </div>
        </div>
      </section>

      <div className="library-results-header">
        <p><strong>{filteredCards.length}</strong> {filteredCards.length === 1 ? 'result' : 'results'}</p>
        {hasActiveFilters && <button className="text-button" onClick={clearFilters}>Clear filters <Icon name="close" size={14} /></button>}
      </div>

      <CardGrid
        cards={filteredCards}
        templates={workspace.templates}
        onSelectCard={(cardId) => navigate({ page: 'card-editor', cardId })}
        layout={layout}
        emptyTitle={hasActiveFilters ? 'No cards match these filters' : 'Your library is ready for its first card'}
        emptyDescription={hasActiveFilters ? 'Try a broader search or clear your filters.' : 'Create a card from a template to get started.'}
      />
    </div>
  );
}
