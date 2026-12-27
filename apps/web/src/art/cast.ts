/** Who plays whom: customers take these classes in order of arrival. Also the rows of the sheet. */
export const ADVENTURER_CLASSES = [
  'knight',
  'dark-wizard',
  'priest',
  'archer',
  'lancer',
  'monk',
  'chemist',
  'thief',
  'bard',
  'beastmaster',
] as const;

/** Cashiers take these in order of their ids. */
export const SHOPKEEPERS = ['goblin', 'dragon', 'mimic'] as const;

export type AdventurerClass = (typeof ADVENTURER_CLASSES)[number];
export type Monster = (typeof SHOPKEEPERS)[number];

/** The number at the end of an id such as `customer-3` decides the part it plays. */
export function roleOf(actorId: string): AdventurerClass | Monster | undefined {
  const [, kind, number] = /^(customer|cashier)-(\d+)$/.exec(actorId) ?? [];
  const cast = kind === 'customer' ? ADVENTURER_CLASSES : SHOPKEEPERS;
  return kind === undefined ? undefined : cast[(Number(number) - 1) % cast.length];
}
