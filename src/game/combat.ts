export type Weapon = 'club' | 'pipe' | 'chain';
export type Attack = 'punch' | 'kick' | 'weapon';
export type Strike = Exclude<Attack, 'weapon'> | Weapon;

export const weapons = ['club', 'chain', 'pipe'] as const satisfies readonly Weapon[];

export const strikes: Record<Strike, { label: string; power: number; reach: number; recovery: number }> = {
  punch: { label: 'PUNCH', power: 36, reach: 0.52, recovery: 0.42 },
  kick: { label: 'KICK', power: 58, reach: 0.69, recovery: 0.72 },
  club: { label: 'CLUB', power: 78, reach: 0.68, recovery: 0.55 },
  pipe: { label: 'PIPE', power: 105, reach: 0.61, recovery: 0.65 },
  chain: { label: 'CHAIN', power: 73, reach: 0.95, recovery: 0.61 },
};
