import { BIKES, COURSES } from './courses';
import type { RaceStatus } from './race';

type CareerState = 'active' | 'bankrupt' | 'champion';

export type Career = {
  version: 1;
  cash: number;
  round: number;
  equipped: number;
  owned: number[];
  state: CareerState;
};

export type Statement = {
  prize: number;
  repairs: number;
  hospital: number;
  fine: number;
  qualified: boolean;
  balance: number;
};

const prizes = [800, 625, 475];
const startingCash = 650;

export function newCareer(): Career {
  return { version: 1, cash: startingCash, round: 0, equipped: 0, owned: [0], state: 'active' };
}

export function readCareer(saved: string): Career | null {
  const data = JSON.parse(saved) as Partial<Career> | null;
  if (!data || data.version !== 1 || typeof data.cash !== 'number' || !Number.isSafeInteger(data.cash) || data.cash < 0
    || typeof data.round !== 'number' || !Number.isInteger(data.round) || !COURSES[data.round]
    || typeof data.equipped !== 'number' || !Number.isInteger(data.equipped) || !BIKES[data.equipped]
    || !Array.isArray(data.owned) || !data.owned.includes(0) || !data.owned.includes(data.equipped)
    || !data.owned.every((id) => Number.isInteger(id) && BIKES[id])
    || (data.state !== 'active' && data.state !== 'bankrupt' && data.state !== 'champion')) return null;
  return data as Career;
}

export function equipBike(career: Career, model: number): Career {
  const bike = BIKES[model];
  if (!bike || career.state !== 'active' || career.equipped === model) return career;
  if (career.owned.includes(model)) return { ...career, equipped: model };
  if (career.cash < bike.price) return career;
  return { ...career, cash: career.cash - bike.price, owned: [...career.owned, model], equipped: model };
}

type RaceResult = Pick<RaceStatus, 'outcome' | 'course' | 'place' | 'condition' | 'crashes'>;

export function settleCareer(career: Career, result: RaceResult) {
  if (career.state !== 'active' || !result.outcome || result.course !== COURSES[career.round]) return null;
  const placePrize = result.outcome === 'finished' ? prizes[result.place - 1] : undefined;
  const qualified = placePrize !== undefined;
  const prize = qualified ? placePrize + career.round * 250 : 0;
  const repairs = (100 - result.condition) * 4;
  const hospital = result.crashes * 70;
  const fine = result.outcome === 'busted' ? 285 : 0;
  const cash = Math.max(0, career.cash + prize - repairs - hospital - fine);
  const wonSeries = qualified && career.round === COURSES.length - 1;
  const state: CareerState = cash === 0 ? 'bankrupt' : wonSeries ? 'champion' : 'active';
  const round = qualified && !wonSeries && state === 'active' ? career.round + 1 : career.round;
  return { career: { ...career, cash, round, state }, statement: { prize, repairs, hospital, fine, qualified, balance: cash } };
}
