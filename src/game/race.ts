import { Attack, attacks, HandWeapon, Strike, strikes } from './combat';
import { Bike, BIKES, Course, COURSES, trackGrade, trackHeading } from './courses';
import { makePickups, makeTraffic, Pickup, Traffic } from './roadObjects';

export const TURBO_INCREMENT = 16;
export const RIDER_COUNT = 8;
export const ROAD_HALF = 7.8;
export const PLAYER_DOWN_DURATION = 2.15;
export const RIVAL_DOWN_DURATION = 2.45;

export type Phase = 'ready' | 'countdown' | 'racing' | 'paused' | 'finished';
export type Control = 'accelerate' | 'brake' | 'left' | 'right' | 'boost' | Attack;
export type Controls = Record<Control, boolean>;
export type Outcome = 'finished' | 'busted' | 'wrecked' | 'retired';
export type Swing = { strike: Strike; side: -1 | 1; remaining: number };

type Rival = {
  x: number;
  distance: number;
  speed: number;
  lane: number;
  color: string;
  stagger: number;
  balance: number;
  down: number;
  cooldown: number;
  swing: Swing | null;
};

type PlayerSwing = Swing & { target: Rival | undefined };

export type Race = {
  phase: Phase;
  course: Course;
  bike: Bike;
  countdown: number;
  elapsed: number;
  distance: number;
  speed: number;
  x: number;
  lean: number;
  boost: number;
  boosting: boolean;
  throttle: boolean;
  swing: PlayerSwing | null;
  cooldown: number;
  shake: number;
  notice: string;
  noticeTime: number;
  place: number;
  condition: number;
  balance: number;
  grace: number;
  down: number;
  crashes: number;
  knockdowns: number;
  weapon: HandWeapon | null;
  chainEquipped: boolean;
  outcome: Outcome | null;
  rivals: Rival[];
  pickups: Pickup[];
  traffic: Traffic[];
  trafficIndex: number;
  police: { distance: number; x: number } | null;
  pursuitStarted: boolean;
};

export type RaceStatus = Pick<
  Race,
  'phase' | 'course' | 'bike' | 'countdown' | 'distance' | 'place' | 'boost' | 'boosting' | 'throttle' | 'elapsed' | 'notice'
  | 'condition' | 'crashes' | 'knockdowns' | 'weapon' | 'chainEquipped' | 'outcome'
> & { kmh: number; police: 'pursuit' | 'nearby' | null };

const grid = [
  { lane: 0.45, distance: 11, speed: 44, color: '#efb441' },
  { lane: -0.5, distance: 18, speed: 46, color: '#39bbab' },
  { lane: 0.12, distance: 27, speed: 47, color: '#a87de8' },
  { lane: 0.67, distance: 38, speed: 50, color: '#e5dcd2' },
  { lane: -0.63, distance: 53, speed: 51.5, color: '#f48753' },
  { lane: -0.1, distance: 69, speed: 54, color: '#578edd' },
  { lane: 0.48, distance: 84, speed: 56, color: '#db5691' },
];

export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function emptyControls(): Controls {
  return {
    accelerate: false, brake: false, left: false, right: false, boost: false,
    punch: false, kick: false, weapon: false, chain: false,
  };
}

export function createRace(phase: 'ready' | 'countdown' = 'ready', course: Course = COURSES[0], bike: Bike = BIKES[0]): Race {
  return {
    phase,
    course,
    bike,
    countdown: 3,
    elapsed: 0,
    distance: 0,
    speed: 0,
    x: -0.1,
    lean: 0,
    boost: 1,
    boosting: false,
    throttle: false,
    swing: null,
    cooldown: 0,
    shake: 0,
    notice: '',
    noticeTime: 0,
    place: RIDER_COUNT,
    condition: 100,
    balance: 100,
    grace: 0,
    down: 0,
    crashes: 0,
    knockdowns: 0,
    weapon: null,
    chainEquipped: false,
    outcome: null,
    rivals: grid.map((rival, index) => ({
      ...rival,
      speed: rival.speed + course.difficulty * 4.7,
      x: rival.lane,
      stagger: 0,
      balance: 100,
      down: 0,
      cooldown: 1.6 + (index % 3) * 0.5,
      swing: null,
    })),
    pickups: makePickups(course),
    traffic: [],
    trafficIndex: 0,
    police: null,
    pursuitStarted: false,
  };
}

export function readStatus(race: Race): RaceStatus {
  return {
    phase: race.phase,
    course: race.course,
    bike: race.bike,
    countdown: Math.ceil(race.countdown),
    distance: race.distance,
    kmh: Math.round(race.speed * 3.6),
    place: race.place,
    boost: race.boost,
    boosting: race.boosting,
    throttle: race.throttle,
    elapsed: race.elapsed,
    notice: race.notice,
    condition: Math.ceil(race.condition),
    crashes: race.crashes,
    knockdowns: race.knockdowns,
    weapon: race.weapon,
    chainEquipped: race.chainEquipped,
    outcome: race.outcome,
    police: !race.police ? null : race.distance - race.police.distance < 35 ? 'nearby' : 'pursuit',
  };
}

function announce(race: Race, message: string) {
  race.notice = message;
  race.noticeTime = 1.15;
}

function finish(race: Race, outcome: Outcome) {
  race.outcome = outcome;
  race.phase = 'finished';
  race.boosting = false;
  race.throttle = false;
  race.swing = null;
  race.notice = '';
}

export function retireRace(race: Race) {
  if (race.phase === 'paused') finish(race, 'retired');
}

function crash(race: Race, damage: number, notice: string) {
  race.crashes += 1;
  race.condition = Math.max(0, race.condition - damage);
  race.speed = 0;
  race.down = PLAYER_DOWN_DURATION;
  race.swing = null;
  race.boosting = false;
  race.throttle = false;
  race.shake = 0.88;
  announce(race, notice);
  if (!race.condition) finish(race, 'wrecked');
}

function tickSwing<T extends Swing>(swing: T | null, dt: number) {
  if (!swing) return null;
  swing.remaining -= dt;
  return swing.remaining > 0 ? swing : null;
}

function inAttackLine(race: Race, rival: Rival, strike: Strike, aim: number, travel: number) {
  const { reach, behind, ahead } = strikes[strike];
  const gap = rival.distance - race.distance;
  const side = (rival.x - race.x) * ROAD_HALF;
  return rival.down === 0 && gap >= -behind - travel && gap <= ahead + travel &&
    Math.abs(side) <= reach + travel * 0.2 && side * aim >= 0 &&
    (strike !== 'kick' || Math.abs(side) >= 0.55);
}

function findAttackTarget(race: Race, strike: Strike, aim: number) {
  let target: Rival | undefined;
  let closest = Infinity;
  for (const rival of race.rivals) {
    if (!inAttackLine(race, rival, strike, aim, 0)) continue;
    const gap = rival.distance - race.distance;
    const side = (rival.x - race.x) * ROAD_HALF;
    const separation = Math.abs(gap) + Math.abs(side) * 0.77;
    if (separation < closest) {
      closest = separation;
      target = rival;
    }
  }
  return target;
}

function startAttack(race: Race, attack: Attack | undefined, steer: number) {
  if (!attack || race.cooldown > 0 || race.speed < 6) return;
  const strike = attack === 'weapon' ? race.weapon : attack;
  if (!strike || (strike === 'chain' && !race.chainEquipped)) {
    announce(race, strike === 'chain' ? 'PICK UP A CHAIN' : 'PICK UP A CLUB OR PIPE');
    return;
  }
  const { recovery, duration } = strikes[strike];
  const target = findAttackTarget(race, strike, steer);
  const side = (target ? target.x < race.x : steer < 0) ? -1 : 1;
  race.swing = { strike, side, remaining: duration, target };
  race.cooldown = recovery;
}

function advancePlayerSwing(race: Race, dt: number) {
  const swing = race.swing;
  if (!swing) return;
  const { strike, side } = swing;
  const { label, power, duration, impact, stagger } = strikes[strike];
  const impactRemaining = duration * (1 - impact);
  const before = swing.remaining;
  race.swing = tickSwing(swing, dt);
  if (before <= impactRemaining || swing.remaining > impactRemaining) return;

  // Keep the intended rider through small shifts during the wind-up.
  const target = swing.target && inAttackLine(race, swing.target, strike, side, 4.5)
    ? swing.target
    : findAttackTarget(race, strike, side);
  if (!target) return;
  target.balance -= power;
  target.stagger = side * stagger;
  race.shake = 0.28;
  if (target.balance > 0) {
    announce(race, strike === 'chain' ? 'CHAIN PULL' : label + ' HIT');
    return;
  }
  target.down = RIVAL_DOWN_DURATION;
  target.swing = null;
  race.knockdowns += 1;
  race.boost = Math.min(1, race.boost + 0.17);
  announce(race, label + ' KNOCKDOWN');
}

function moveRival(race: Race, rival: Rival, index: number, dt: number) {
  rival.cooldown = Math.max(0, rival.cooldown - dt);
  rival.swing = tickSwing(rival.swing, dt);
  if (rival.down > 0) {
    rival.down = Math.max(0, rival.down - dt);
    rival.distance += rival.down * 1.9 * dt;
    rival.x = clamp(rival.x + rival.stagger * dt * 0.48, -1.23, 1.23);
    if (rival.down === 0) {
      rival.balance = 100;
      rival.cooldown = 1.65;
    }
    return;
  }
  rival.balance = Math.min(100, rival.balance + dt * 7);
  const weave = 0.19 * Math.sin(race.elapsed * (0.56 + index * 0.045) + index * 1.7);
  const speed = Math.min(rival.speed, race.elapsed * 17) + 2.6 * Math.sin(race.elapsed * 0.9 + index);
  const nearbyCar = race.traffic.find((car) =>
    car.distance > rival.distance && car.distance - rival.distance < 40 && Math.abs(rival.x - car.x) * ROAD_HALF < 2.1);
  const lane = nearbyCar ? (nearbyCar.x > 0 ? -0.12 : 0.12) : rival.lane + weave;
  rival.stagger *= Math.max(0, 1 - dt * 2);
  rival.x = clamp(rival.x + (lane - rival.x + rival.stagger) * dt * 2.2, -1.22, 1.22);
  rival.distance += Math.max(0, speed - 24 * Math.abs(rival.stagger)) * dt;
}

function rivalContact(race: Race, rival: Rival, index: number) {
  if (race.down > 0 || race.grace > 0 || rival.down > 0 || race.elapsed < 2) return;
  const gap = rival.distance - race.distance;
  const side = (rival.x - race.x) * ROAD_HALF;
  if (gap > -2.2 && gap < 3.5 && Math.abs(side) < 3.05 && rival.cooldown === 0 && !race.swing) {
    const strike = (index + race.course.difficulty) % 3 === 0 ? 'kick' : 'punch';
    rival.swing = { strike, side: side > 0 ? -1 : 1, remaining: strikes[strike].duration };
    rival.cooldown = 2.8 - race.course.difficulty * 0.32;
    race.balance -= strike === 'kick' ? 58 : 37;
    race.speed *= 0.86;
    race.x = clamp(race.x + (side > 0 ? -0.83 : 0.83) / ROAD_HALF, -1.44, 1.44);
    race.grace = 0.65;
    race.shake = 0.5;
    if (race.balance <= 0) crash(race, 16, 'RIVAL KNOCKDOWN');
    else announce(race, 'RIVAL ' + strikes[strike].label);
  } else if (gap > -1.15 && gap < 2.9 && Math.abs(side) < 0.99 && race.shake === 0) {
    race.speed *= 0.87;
    race.x = clamp(race.x + (side < 0 ? 0.68 : -0.68) / ROAD_HALF, -1.44, 1.44);
    race.shake = 0.42;
  }
}

function roadEncounters(race: Race, dt: number) {
  const trafficSpacing = 170 - race.course.difficulty * 28;
  if (race.distance >= race.trafficIndex * trafficSpacing) {
    race.traffic.push(makeTraffic(race.trafficIndex, race.distance, race.course));
    race.trafficIndex += 1;
  }
  for (const car of race.traffic) {
    car.distance += car.speed * dt;
    if (race.down > 0 || race.grace > 0) continue;
    if (Math.abs(car.x - race.x) * ROAD_HALF < 1.51 && Math.abs(car.distance - race.distance) < 3.5) {
      crash(race, car.speed < 0 ? 29 : 20, 'TRAFFIC CRASH');
    }
  }
  if (race.traffic[0]?.distance < race.distance - 140) {
    race.traffic = race.traffic.filter((car) => car.distance >= race.distance - 140);
  }

  if (race.down > 0 || race.grace > 0) return;
  for (const pickup of race.pickups) {
    if (pickup.taken || Math.abs(pickup.distance - race.distance) > 2.9 || Math.abs(pickup.x - race.x) * ROAD_HALF > 1.4) continue;
    pickup.taken = true;
    if (pickup.weapon === 'chain') race.chainEquipped = true;
    else race.weapon = pickup.weapon;
    announce(race, strikes[pickup.weapon].label + ' EQUIPPED');
    break;
  }
}

function updatePursuit(race: Race, dt: number) {
  if (!race.pursuitStarted && race.distance >= race.course.pursuitAt) {
    race.pursuitStarted = true;
    race.police = { distance: race.distance - 94, x: 0.56 };
    announce(race, 'POLICE PURSUIT');
  }
  const police = race.police;
  if (!police) return;
  const gap = race.distance - police.distance;
  police.x += (clamp(race.x + 0.43, -0.78, 0.86) - police.x) * Math.min(1, dt * 2);
  // The cruiser slows beside the racer until a crash gives it a chance to close the gap.
  const speed = 63 + race.course.difficulty * 3.8;
  police.distance += (gap < 9 && race.down === 0 ? Math.min(speed, Math.max(0, race.speed - 3)) : speed) * dt;
  if (race.down > 0 && race.distance - police.distance < 9) finish(race, 'busted');
  else if (gap > 155) {
    race.police = null;
    announce(race, 'PURSUIT CLEARED');
  }
}

export function advanceRace(race: Race, input: Controls, dt: number) {
  if (dt <= 0) return;
  if (race.phase === 'countdown') {
    race.countdown = Math.max(0, race.countdown - dt);
    if (race.countdown === 0) {
      race.phase = 'racing';
      announce(race, 'GO!');
    }
    return;
  }
  if (race.phase !== 'racing') return;

  const recovering = race.down > 0;
  race.throttle = !recovering && input.accelerate && !input.brake;
  race.elapsed += dt;
  race.cooldown = Math.max(0, race.cooldown - dt);
  race.grace = Math.max(0, race.grace - dt);
  race.down = Math.max(0, race.down - dt);
  race.shake = Math.max(0, race.shake - dt * 2.7);
  race.noticeTime = Math.max(0, race.noticeTime - dt);
  if (race.noticeTime === 0) race.notice = '';
  advancePlayerSwing(race, dt);

  const previousDistance = race.distance;
  if (recovering && race.down === 0) {
    race.balance = 100;
    race.grace = 1.05;
  }
  if (!recovering) {
    race.balance = Math.min(100, race.balance + dt * 13);
    const ratio = race.speed / race.bike.topSpeed;
    const steer = Number(input.right) - Number(input.left);
    const bend = trackHeading(race.distance + 18, race.course) - trackHeading(race.distance, race.course);
    const steeringSpeed = steer * (0.35 + 0.77 * Math.min(1.2, ratio)) * race.bike.handling;
    const bendDrift = bend * ratio * (8.32 / ROAD_HALF);
    race.x = clamp(race.x + (steeringSpeed - bendDrift) * dt, -1.44, 1.44);
    race.lean += (steer - race.lean) * Math.min(1, 9 * dt);
    race.boosting = input.boost && race.throttle && race.boost > 0;
    const offRoad = Math.abs(race.x) > 1.03;
    const topSpeed = race.bike.topSpeed + (race.boosting ? TURBO_INCREMENT : 0);
    const speedLimit = offRoad ? 42 : topSpeed * (0.88 + race.condition * 0.0012);
    if (race.boosting) race.boost = Math.max(0, race.boost - 0.31 * dt);
    else if (!input.boost) race.boost = Math.min(1, race.boost + 0.072 * dt);

    if (input.brake) race.speed = Math.max(0, race.speed - 32 * dt);
    else if (race.speed > speedLimit) race.speed = Math.max(speedLimit, race.speed - (offRoad ? 35 : 14) * dt);
    else if (race.throttle) {
      const acceleration = (race.boosting ? 28 : race.bike.acceleration - 10 * ratio) - trackGrade(race.distance, race.course) * 8;
      race.speed = Math.min(speedLimit, race.speed + acceleration * dt);
    } else race.speed = Math.max(0, race.speed - 5.7 * dt);

    race.distance = Math.min(race.course.length, race.distance + race.speed * dt);
    startAttack(race, attacks.find((attack) => input[attack]), steer);
  }

  const finishFraction = race.distance === race.course.length
    ? (race.course.length - previousDistance) / (race.speed * dt)
    : 1;
  let rivalsAhead = 0;
  for (const [index, rival] of race.rivals.entries()) {
    const previousRivalDistance = rival.distance;
    moveRival(race, rival, index, dt);
    const rivalAtFinish = previousRivalDistance + (rival.distance - previousRivalDistance) * finishFraction;
    if (rivalAtFinish > race.distance) rivalsAhead += 1;
    if (race.distance < race.course.length) rivalContact(race, rival, index);
  }
  if (race.place > rivalsAhead + 1 && race.notice === '') announce(race, 'OVERTAKE');
  race.place = rivalsAhead + 1;
  if (race.distance === race.course.length) {
    race.elapsed -= dt * (1 - finishFraction);
    finish(race, 'finished');
    return;
  }

  roadEncounters(race, dt);
  if (race.outcome === null) updatePursuit(race, dt);
}
