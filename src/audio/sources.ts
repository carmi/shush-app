export type NoiseKind = 'pink' | 'white' | 'brown' | 'shhh' | 'ocean';

export type Source = {
  id: NoiseKind;
  label: string;
  description: string;
};

export const sources: Source[] = [
  { id: 'pink', label: 'Pink noise', description: 'Warm, balanced hiss.' },
  { id: 'white', label: 'White noise', description: 'Bright, airy static.' },
  { id: 'brown', label: 'Brown noise', description: 'Deep, low rumble.' },
  { id: 'shhh', label: 'Shhh', description: 'Breath-rhythm shushing.' },
  { id: 'ocean', label: 'Ocean', description: 'Slow, rolling waves.' },
];

export function getSource(id: string): Source | undefined {
  return sources.find((s) => s.id === id);
}
