import { useMemo, useState } from 'react';
import type { CollectionSnapshot } from '../../domain/collections/Collection';
import { getCollectionDepth, getDescendantCollectionIds } from '../collectionUtils';
import { CardGrid } from '../components/CardGrid';
import { CollectionFormDialog } from '../components/CollectionFormDialog';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { Icon } from '../components/Icon';
import { Modal } from '../components/Modal';
import { PageHeader } from '../components/PageHeader';
import { formatShortDate, getErrorMessage } from '../formatters';
import { useStudio } from '../StudioContext';

interface CollectionsPageProps {
  collectionId?: string;
}

interface CollectionFormState {
  collection?: CollectionSnapshot;
  defaultParentId?: string | null;
}

export function CollectionsPage({ collectionId }: CollectionsPageProps) {
  const {
    application,
    workspace,
    refreshWorkspace,
    showToast,
    navigate,
  } = useStudio();
  const [collectionForm, setCollectionForm] = useState<CollectionFormState | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isCardPickerOpen, setIsCardPickerOpen] = useState(false);
  const [cardPickerSearch, setCardPickerSearch] = useState('');
  const [busyCardId, setBusyCardId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const selectedCollection = workspace.collections.find(
    (collection) => collection.id === collectionId,
  ) ?? workspace.collections[0];
  const orderedCollections = useMemo(() => {
    const visitCollections = (
      parentCollectionId: string | null,
    ): CollectionSnapshot[] => workspace.collections
      .filter((collection) => collection.parentCollectionId === parentCollectionId)
      .sort((firstCollection, secondCollection) => firstCollection.name.localeCompare(secondCollection.name))
      .flatMap((collection) => [collection, ...visitCollections(collection.id)]);

    return visitCollections(null);
  }, [workspace.collections]);
  const selectedGroupIds = selectedCollection
    ? getDescendantCollectionIds(workspace.collections, selectedCollection.id)
    : new Set<string>();
  const selectedCards = selectedCollection
    ? workspace.cards.filter((card) => workspace.collections.some(
        (collection) => selectedGroupIds.has(collection.id) && collection.cardIds.includes(card.id),
      ))
    : [];
  const directCardCount = selectedCollection?.cardIds.length ?? 0;
  const childGroupCount = selectedCollection
    ? workspace.collections.filter(
        (collection) => collection.parentCollectionId === selectedCollection.id,
      ).length
    : 0;
  const filteredPickerCards = workspace.cards.filter((card) =>
    `${card.name} ${card.cardType} ${card.fieldValues.faction ?? ''}`
      .toLowerCase()
      .includes(cardPickerSearch.toLowerCase()),
  );

  const handleDelete = async () => {
    if (!selectedCollection) return;
    setIsDeleting(true);
    setErrorMessage('');

    try {
      await application.deleteCollection(selectedCollection.id);
      await refreshWorkspace();
      showToast(`Collection “${selectedCollection.name}” was deleted.`);
      setIsDeleteDialogOpen(false);
      navigate({ page: 'collections' });
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
      setIsDeleteDialogOpen(false);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleMembershipChange = async (cardId: string, shouldIncludeCard: boolean) => {
    if (!selectedCollection) return;
    setBusyCardId(cardId);
    setErrorMessage('');

    try {
      await application.changeCardCollectionMembership(
        cardId,
        selectedCollection.id,
        shouldIncludeCard,
      );
      await refreshWorkspace();
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setBusyCardId(null);
    }
  };

  return (
    <div className="page collections-page">
      <PageHeader
        eyebrow="Collections"
        title="Organize without limits."
        description="Build base games, factions, card types, and nested groups that fit your design."
        actions={
          <button className="button button--primary" onClick={() => setCollectionForm({})}>
            <Icon name="plus" size={18} /> New collection
          </button>
        }
      />

      {errorMessage && <div className="form-error" role="alert">{errorMessage}</div>}

      {workspace.collections.length === 0 ? (
        <EmptyState
          icon="collections"
          title="Create your first collection"
          description="Collections let the same card belong to a base game, a faction, and a card type at once."
          action={<button className="button button--primary" onClick={() => setCollectionForm({})}>Create collection</button>}
        />
      ) : (
        <div className="collections-layout">
          <aside className="panel collection-tree-panel">
            <div className="panel__header">
              <div><h2>Your groups</h2><p>{workspace.collections.length} collections</p></div>
            </div>
            <nav className="collection-tree" aria-label="Collection groups">
              {orderedCollections.map((collection) => (
                <button
                  key={collection.id}
                  className={selectedCollection?.id === collection.id ? 'is-selected' : ''}
                  style={{ paddingLeft: `${14 + getCollectionDepth(workspace.collections, collection.id) * 17}px` }}
                  onClick={() => navigate({ page: 'collections', collectionId: collection.id })}
                >
                  <span className="collection-color" style={{ backgroundColor: collection.accentColor }} />
                  <span>{collection.name}</span>
                  <small>{collection.cardIds.length}</small>
                </button>
              ))}
            </nav>
            <button className="collection-tree__add" onClick={() => setCollectionForm({})}>
              <Icon name="plus" size={16} /> Add a root collection
            </button>
          </aside>

          {selectedCollection && (
            <section
              className="collection-detail"
              style={{ '--collection-accent': selectedCollection.accentColor } as React.CSSProperties}
            >
              <header className="panel collection-detail__header">
                <div className="collection-detail__title">
                  <span className="collection-detail__icon"><Icon name="folder" size={25} /></span>
                  <div>
                    <span className="eyebrow">{selectedCollection.parentCollectionId ? 'Nested collection' : 'Root collection'}</span>
                    <h2>{selectedCollection.name}</h2>
                    <p>{selectedCollection.description || 'No description yet.'}</p>
                  </div>
                </div>
                <div className="collection-detail__actions">
                  <button className="button button--secondary button--small" onClick={() => setCollectionForm({ collection: selectedCollection })}><Icon name="edit" size={15} /> Edit</button>
                  <button className="button button--secondary button--small" onClick={() => setCollectionForm({ defaultParentId: selectedCollection.id })}><Icon name="plus" size={15} /> Add group</button>
                  <button className="icon-button icon-button--danger" onClick={() => setIsDeleteDialogOpen(true)} aria-label="Delete collection"><Icon name="trash" size={17} /></button>
                </div>
                <div className="collection-detail__stats">
                  <span><strong>{selectedCards.length}</strong> cards including groups</span>
                  <span><strong>{directCardCount}</strong> direct cards</span>
                  <span><strong>{childGroupCount}</strong> direct groups</span>
                  <span>Updated {formatShortDate(selectedCollection.updatedAt)}</span>
                </div>
              </header>

              <section className="panel collection-cards-panel">
                <div className="panel__header">
                  <div><h2>Cards in this collection</h2><p>Cards from nested groups are included.</p></div>
                  <button className="button button--secondary button--small" onClick={() => setIsCardPickerOpen(true)}><Icon name="plus" size={16} /> Add or remove cards</button>
                </div>
                <CardGrid
                  cards={selectedCards}
                  templates={workspace.templates}
                  onSelectCard={(cardId) => navigate({ page: 'card-editor', cardId })}
                  emptyTitle="This collection is empty"
                  emptyDescription="Add existing cards here, or include them when creating a new card."
                />
              </section>
            </section>
          )}
        </div>
      )}

      {collectionForm && (
        <CollectionFormDialog
          collection={collectionForm.collection}
          defaultParentId={collectionForm.defaultParentId}
          onClose={() => setCollectionForm(null)}
        />
      )}

      {isDeleteDialogOpen && selectedCollection && (
        <ConfirmDialog
          title={`Delete “${selectedCollection.name}”?`}
          description="The cards themselves will stay in your library. Groups inside this collection must be moved or deleted first."
          confirmLabel="Delete collection"
          onConfirm={handleDelete}
          onCancel={() => setIsDeleteDialogOpen(false)}
          isBusy={isDeleting}
          isDestructive
        />
      )}

      {isCardPickerOpen && selectedCollection && (
        <Modal
          title={`Cards in “${selectedCollection.name}”`}
          description="Changes apply directly to this collection, not its nested groups."
          onClose={() => setIsCardPickerOpen(false)}
          size="large"
          footer={<button className="button button--primary" onClick={() => setIsCardPickerOpen(false)}>Done</button>}
        >
          <div className="library-search card-picker-search">
            <Icon name="search" size={18} />
            <input
              value={cardPickerSearch}
              onChange={(changeEvent) => setCardPickerSearch(changeEvent.target.value)}
              placeholder="Search your library…"
              aria-label="Search cards to add"
              autoFocus
            />
          </div>
          <div className="card-picker-list">
            {filteredPickerCards.map((card) => {
              const isIncluded = selectedCollection.cardIds.includes(card.id);
              return (
                <label className="card-picker-row" key={card.id}>
                  <input
                    type="checkbox"
                    checked={isIncluded}
                    disabled={busyCardId === card.id}
                    onChange={(changeEvent) => handleMembershipChange(card.id, changeEvent.target.checked)}
                  />
                  <span className="card-picker-row__icon"><Icon name="cards" size={19} /></span>
                  <span><strong>{card.name}</strong><small>{card.cardType} · {card.fieldValues.faction || 'Unaligned'}</small></span>
                  <span className={isIncluded ? 'membership-status is-included' : 'membership-status'}>
                    {busyCardId === card.id ? 'Saving…' : isIncluded ? 'Included' : 'Not included'}
                  </span>
                </label>
              );
            })}
          </div>
        </Modal>
      )}
    </div>
  );
}
