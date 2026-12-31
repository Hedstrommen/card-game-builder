import type { CardFieldValues } from '../domain/cards/Card';
import type { CardTemplateSnapshot } from '../domain/templates/CardTemplate';

export function getCreationFieldValues(
  template: CardTemplateSnapshot | undefined,
  previousValues: Readonly<CardFieldValues> = {},
): CardFieldValues {
  const currentVersion = template?.versions.find(
    (version) => version.id === template.currentVersionId,
  );

  if (!currentVersion) {
    return {};
  }

  return Object.fromEntries(
    currentVersion.fields.map((field) => [
      field.key,
      previousValues[field.key] ?? field.defaultValue,
    ]),
  );
}
