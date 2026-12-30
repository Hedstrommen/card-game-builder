export function formatShortDate(timestamp: string): string {
  return new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(timestamp));
}

const FACTION_COLORS: Record<string, string> = {
  Guardian: '#3478c9',
  Seeker: '#d39a2d',
  Rogue: '#27876f',
  Mystic: '#8a5bbf',
  Survivor: '#c65d4b',
  Neutral: '#7b8494',
  Mythos: '#4b5568',
};

export function getFactionColor(faction: string | undefined): string {
  return (faction && FACTION_COLORS[faction]) || '#7b8494';
}

export function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}
