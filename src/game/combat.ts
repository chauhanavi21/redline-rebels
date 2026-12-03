export type Weapon = 'club' | 'pipe' | 'chain';
export type Attack = 'punch' | 'kick' | 'weapon';
export type Strike = Exclude<Attack, 'weapon'> | Weapon;

export const weapons = ['club', 'chain', 'pipe'] as const satisfies readonly Weapon[];

export const strikes: Record<Strike, { label: string; power: number; reach: number; recovery: number }> = {
  punch: { label: 'PUNCH', power: 36, reach: 2.7, recovery: 0.42 },
  kick: { label: 'KICK', power: 58, reach: 3.6, recovery: 0.72 },
  club: { label: 'CLUB', power: 78, reach: 3.5, recovery: 0.55 },
  pipe: { label: 'PIPE', power: 105, reach: 3.2, recovery: 0.65 },
  chain: { label: 'CHAIN', power: 73, reach: 4.9, recovery: 0.61 },
};
