# Cardforge architecture

## Bounded contexts

### Collections

`Collection` is an aggregate root. It owns its name, description, accent color, optional parent, and direct card membership ids. Cards can belong to multiple collections, and parent groups can include cards from descendant groups in presentation queries.

Invariants:

- Names and accent colors are validated by the domain.
- A collection cannot be its own parent.
- Updates cannot move a collection beneath itself or a descendant.
- Membership is unique.
- A collection with child groups cannot be deleted until those groups are moved or deleted.

### Templates

`CardTemplate` is an aggregate root. `TemplateVersion`, `TemplateField`, and `TemplateLayout` are immutable value objects. Every saved edit creates a new version; restoring an older version also creates a new version rather than modifying history.

Invariants:

- A template starts at version 1 and always has a valid current version.
- Field keys are unique and use camelCase.
- Select fields require options.
- Version numbers are positive and increase monotonically.
- Layout colors and field definitions are validated when restored from persistence.

### Cards

`Card` is an aggregate root. It references a template and a specific template version, so a template edit does not silently change existing cards.

Invariants:

- Names, required fields, and numeric fields are validated by application use cases using domain rules.
- Applying a template preserves values with matching field keys.
- New fields receive their template defaults.
- Fields removed from the new template are omitted from the card’s active values.
- Bulk updates validate every matching card before saving any of them.
- Deleting a card also removes its collection memberships.

## Application workflows

Use cases in `src/application/use-cases` orchestrate loading aggregates, invoking domain behavior, and persisting results. `CardforgeApplication` is a framework-agnostic facade used by the composition root and React presentation layer.

Important ports:

- `CollectionRepository`
- `CardTemplateRepository`
- `CardRepository`
- `WorkspaceBackupRepository`
- `IdGenerator`
- `Clock`

The local-storage adapters implement these ports. Tests use independent in-memory implementations, so business workflows do not depend on browser APIs.

## Backup validation

Workspace import reconstructs every aggregate before writing. It also checks:

- Supported backup format and unique ids.
- Existing parent collections and template versions.
- Existing cards referenced by collections.
- Acyclic collection hierarchies.

Replacement is written as one workspace snapshot through `LocalStorageWorkspaceStore`.

## Presentation

React is restricted to input, output, navigation, and derived viewing concerns such as filtering. Card previews are driven entirely by template-version snapshots and card field values. Hash routes provide shareable browser history without adding a routing dependency.

The responsive layout uses a desktop sidebar, tablet drawers, a mobile bottom navigation bar, container-relative card previews, reduced-motion support, visible focus states, and a print stylesheet for individual cards.
