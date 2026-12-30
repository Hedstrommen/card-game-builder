import type { CardforgeApplication } from '../../application/ApplicationContract';
import type { LocalStorageWorkspaceStore } from './LocalStorageWorkspaceStore';

export class StarterWorkspaceSeeder {
  constructor(
    private readonly application: CardforgeApplication,
    private readonly workspaceStore: LocalStorageWorkspaceStore,
  ) {}

  async seed(): Promise<void> {
    if (this.workspaceStore.hasSavedWorkspace()) {
      return;
    }

    const baseGameCollection = await this.application.createCollection({
      name: 'The Last Light — Base game',
      description: 'Core cards for an original scenario of mystery and discovery.',
      parentCollectionId: null,
      accentColor: '#635bdf',
    });
    const playerCardsCollection = await this.application.createCollection({
      name: 'Player cards',
      description: 'Assets, events, skills, and investigators.',
      parentCollectionId: baseGameCollection.id,
      accentColor: '#2f80ed',
    });
    const encounterCollection = await this.application.createCollection({
      name: 'Encounter deck',
      description: 'Locations and enemies for the scenario deck.',
      parentCollectionId: baseGameCollection.id,
      accentColor: '#d45d79',
    });
    const factionCollection = await this.application.createCollection({
      name: 'Factions',
      description: 'Alternative ways to browse the same cards.',
      parentCollectionId: null,
      accentColor: '#f2994a',
    });
    const seekerCollection = await this.application.createCollection({
      name: 'Seekers',
      description: 'Cards for investigators who value knowledge.',
      parentCollectionId: factionCollection.id,
      accentColor: '#2f80ed',
    });

    const assetTemplate = await this.application.createTemplate({
      name: 'Classic Asset',
      description: 'A flexible asset with cost, level, slot, and rules.',
      cardType: 'Asset',
      accentColor: '#635bdf',
    });
    const eventTemplate = await this.application.createTemplate({
      name: 'Quick Event',
      description: 'A clean one-shot event layout.',
      cardType: 'Event',
      accentColor: '#2f80ed',
    });
    const skillTemplate = await this.application.createTemplate({
      name: 'Skill Card',
      description: 'A skill layout with prominent icons and rules.',
      cardType: 'Skill',
      accentColor: '#27876f',
    });
    const investigatorTemplate = await this.application.createTemplate({
      name: 'Investigator',
      description: 'Health, sanity, skill values, and investigator abilities.',
      cardType: 'Investigator',
      accentColor: '#8a5bbF',
    });
    const enemyTemplate = await this.application.createTemplate({
      name: 'Encounter Enemy',
      description: 'A menacing enemy stat block and rules layout.',
      cardType: 'Enemy',
      accentColor: '#c64f6c',
    });
    const locationTemplate = await this.application.createTemplate({
      name: 'Location',
      description: 'Shroud, clues, connections, and location rules.',
      cardType: 'Location',
      accentColor: '#3f7d6b',
    });

    await this.application.createCard({
      name: 'Hand Lamp',
      templateId: assetTemplate.id,
      collectionIds: [playerCardsCollection.id],
      fieldValues: {
        faction: 'Guardian',
        cost: '2',
        level: '0',
        slot: 'Hand',
        artwork: '/artwork/flashlight.svg',
        rules: 'Action: Investigate. You get +1 skill value for this test.\n\nReaction: After you discover a clue, gain 1 resource.',
        flavor: 'A small circle of safety in the dark.',
      },
    });
    await this.application.createCard({
      name: 'Careful Search',
      templateId: eventTemplate.id,
      collectionIds: [playerCardsCollection.id, seekerCollection.id],
      fieldValues: {
        faction: 'Seeker',
        cost: '1',
        level: '2',
        artwork: '/artwork/search.svg',
        rules: 'Action: Investigate. You get +2 skill value for this test. If you succeed, discover an additional clue.',
        flavor: 'The answer was there all along.',
      },
    });
    await this.application.createCard({
      name: 'Open Mind',
      templateId: skillTemplate.id,
      collectionIds: [playerCardsCollection.id, seekerCollection.id],
      fieldValues: {
        faction: 'Seeker',
        level: '1',
        skillIcons: 'Intellect · Wild',
        artwork: '/artwork/sixth-sense.svg',
        rules: 'Reaction: After you commit this card to a skill test, choose one: draw a card, or get +2 skill value for this test.',
        flavor: 'Some doors open only in the mind.',
      },
    });
    await this.application.createCard({
      name: 'Elena Vasquez',
      templateId: investigatorTemplate.id,
      collectionIds: [playerCardsCollection.id],
      fieldValues: {
        faction: 'Survivor',
        subtitle: 'The Cartographer',
        health: '7',
        sanity: '5',
        artwork: '/artwork/elena.svg',
        skills: 'Willpower 3 · Intellect 4 · Combat 2 · Agility 4',
        rules: 'Once per round, when you move to a new location, you may discover 1 clue there.\n\nForced: When Elena would suffer horror, suffer 1 additional horror if she has no clues.',
        flavor: 'Every path leaves a story.',
      },
    });
    await this.application.createCard({
      name: 'Rift Hound',
      templateId: enemyTemplate.id,
      collectionIds: [encounterCollection.id],
      fieldValues: {
        faction: 'Mythos',
        health: '4',
        damage: '2',
        horror: '1',
        artwork: '/artwork/rift-hound.svg',
        rules: 'Hunter. Prey — The investigator with the fewest clues.\n\nForced: After a Rift Hound enters play, place 1 doom on the current agenda.',
        flavor: 'It runs between places that should not touch.',
      },
    });
    await this.application.createCard({
      name: 'The Hidden Stair',
      templateId: locationTemplate.id,
      collectionIds: [encounterCollection.id],
      fieldValues: {
        faction: 'Mythos',
        shroud: '3',
        clues: '2',
        artwork: '/artwork/hidden-stair.svg',
        rules: 'Revelation: Place 1 doom on the current agenda.\n\nAction: Spend 1 clue to move to a connecting location without provoking attacks of opportunity.',
        flavor: 'The steps descend longer than the house is tall.',
        connections: 'Attic · Cellar · Library',
      },
    });
  }
}
