export type HandWeapon = 'club' | 'pipe';
export type Weapon = HandWeapon | 'chain';
export type Attack = 'punch' | 'kick' | 'weapon' | 'chain';
export type Strike = Exclude<Attack, 'weapon'> | Weapon;

export const weapons = ['club', 'chain', 'pipe'] as const satisfies readonly Weapon[];
export const attacks = ['punch', 'kick', 'weapon', 'chain'] as const satisfies readonly Attack[];

export const strikes: Record<Strike, {
  label: string;
  power: number;
  reach: number;
  behind: number;
  ahead: number;
  recovery: number;
  duration: number;
  impact: number;
  stagger: number;
}> = {
  punch: { label: 'PUNCH', power: 36, reach: 2.7, behind: 3.2, ahead: 5.7, recovery: 0.42, duration: 0.32, impact: 0.45, stagger: 0.66 },
  kick: { label: 'KICK', power: 100, reach: Infinity, behind: 4, ahead: 4, recovery: 0.86, duration: 0.44, impact: 0.41, stagger: 1.55 },
  club: { label: 'CLUB', power: 78, reach: 3.5, behind: 3.2, ahead: 5.7, recovery: 0.55, duration: 0.39, impact: 0.48, stagger: 0.8 },
  pipe: { label: 'PIPE', power: 105, reach: 3.2, behind: 3.2, ahead: 5.7, recovery: 0.65, duration: 0.42, impact: 0.48, stagger: 0.92 },
  chain: { label: 'CHAIN', power: 73, reach: 7, behind: 4.5, ahead: 9, recovery: 0.72, duration: 0.55, impact: 0.52, stagger: -0.82 },
};
