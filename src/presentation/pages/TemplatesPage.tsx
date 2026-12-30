import { useMemo, useState } from 'react';
import { CARD_TYPES, type CardType } from '../../domain/templates/CardType';
import { CardPreview } from '../components/CardPreview';
import { EmptyState } from '../components/EmptyState';
import { Icon } from '../components/Icon';
import { PageHeader } from '../components/PageHeader';
import { TemplateFormDialog } from '../components/TemplateFormDialog';
import { formatShortDate } from '../formatters';
import { useStudio } from '../StudioContext';

export function TemplatesPage() {
  const { workspace, navigate } = useStudio();
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [cardTypeFilter, setCardTypeFilter] = useState<'All' | CardType>('All');
  const filteredTemplates = useMemo(() => workspace.templates.filter((template) => {
    const matchesSearch = `${template.name} ${template.description} ${template.cardType}`
      .toLowerCase()
      .includes(searchQuery.toLowerCase());
    return matchesSearch && (cardTypeFilter === 'All' || template.cardType === cardTypeFilter);
  }), [workspace.templates, searchQuery, cardTypeFilter]);

  return (
    <div className="page templates-page">
      <PageHeader
        eyebrow="Template studio"
        title="Design once. Create consistently."
        description="Shape reusable layouts, save every version, and update cards when you are ready."
        actions={
          <button className="button button--primary" onClick={() => setIsCreateDialogOpen(true)}>
            <Icon name="plus" size={18} /> New template
          </button>
        }
      />

      <section className="panel template-toolbar">
        <div className="library-search">
          <Icon name="search" size={19} />
          <input
            value={searchQuery}
            onChange={(changeEvent) => setSearchQuery(changeEvent.target.value)}
            placeholder="Search templates…"
            aria-label="Search templates"
          />
        </div>
        <select value={cardTypeFilter} onChange={(changeEvent) => setCardTypeFilter(changeEvent.target.value as 'All' | CardType)} aria-label="Filter templates by type">
          <option value="All">All card types</option>
          {CARD_TYPES.map((cardType) => <option key={cardType} value={cardType}>{cardType}</option>)}
        </select>
        <span>{filteredTemplates.length} {filteredTemplates.length === 1 ? 'template' : 'templates'}</span>
      </section>

      {filteredTemplates.length === 0 ? (
        <EmptyState
          icon="templates"
          title={workspace.templates.length ? 'No templates match' : 'Create your first template'}
          description={workspace.templates.length ? 'Try another search or card type.' : 'A template defines the fields, layout, and style shared by your cards.'}
          action={!workspace.templates.length ? <button className="button button--primary" onClick={() => setIsCreateDialogOpen(true)}>Create template</button> : undefined}
        />
      ) : (
        <div className="template-grid">
          {filteredTemplates.map((template) => {
            const currentVersion = template.versions.find(
              (version) => version.id === template.currentVersionId,
            )!;
            const sampleFieldValues = Object.fromEntries(
              currentVersion.fields.map((field) => [field.key, field.defaultValue]),
            );
            const cardsUsingTemplate = workspace.cards.filter(
              (card) => card.templateId === template.id,
            ).length;

            return (
              <button
                className="template-tile"
                key={template.id}
                onClick={() => navigate({ page: 'template-editor', templateId: template.id })}
              >
                <div className="template-tile__preview">
                  <CardPreview
                    name={`Sample ${template.cardType}`}
                    cardType={template.cardType}
                    fieldValues={sampleFieldValues}
                    templateVersion={currentVersion}
                    size="thumbnail"
                  />
                  <span className="template-tile__edit"><Icon name="edit" size={16} /> Edit template</span>
                </div>
                <div className="template-tile__info">
                  <div className="template-tile__title">
                    <span className="template-tile__color" style={{ backgroundColor: currentVersion.layout.accentColor }} />
                    <div><h2>{template.name}</h2><p>{template.cardType}</p></div>
                  </div>
                  <p className="template-tile__description">{template.description || 'No description yet.'}</p>
                  <div className="template-tile__meta">
                    <span><Icon name="layers" size={14} /> v{currentVersion.versionNumber} · {template.versions.length} versions</span>
                    <span><Icon name="cards" size={14} /> {cardsUsingTemplate} cards</span>
                  </div>
                  <footer>Updated {formatShortDate(template.updatedAt)} <Icon name="chevronRight" size={16} /></footer>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {isCreateDialogOpen && <TemplateFormDialog onClose={() => setIsCreateDialogOpen(false)} />}
    </div>
  );
}
