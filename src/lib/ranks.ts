// Rank is based on lifetime cash earned (spending never lowers it).
export const RANKS = [
  { min: 0, name: 'Street Rookie' },
  { min: 200, name: 'Hustler' },
  { min: 600, name: 'Wheelman' },
  { min: 1200, name: 'Lieutenant' },
  { min: 2500, name: 'Boss' },
  { min: 5000, name: 'Kingpin' },
] as const;

export function rankFor(lifetime: number) {
  let index = 0;
  RANKS.forEach((r, i) => {
    if (lifetime >= r.min) index = i;
  });
  const current = RANKS[index];
  const next = index + 1 < RANKS.length ? RANKS[index + 1] : undefined;
  const progress = next ? (lifetime - current.min) / (next.min - current.min) : 1;
  return { index, stars: index, current, next, progress, toNext: next ? next.min - lifetime : 0 };
}

export const money = (n: number) => `$${n.toLocaleString('en-US')}`;
