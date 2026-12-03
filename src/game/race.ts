export const TRACK_LENGTH = 3200;
export const TOP_SPEED = 65;
export const BOOST_SPEED = 81;
export const RIDER_COUNT = 8;
export const ROAD_HALF = 5.2;

export type Phase = 'ready' | 'countdown' | 'racing' | 'paused' | 'finished';
export type Control = 'accelerate' | 'brake' | 'left' | 'right' | 'boost' | 'bump';
export type Controls = Record<Control, boolean>;

type Rival = {
  x: number;
  distance: number;
  speed: number;
  lane: number;
  color: string;
  stagger: number;
};

export type Race = {
  phase: Phase;
  countdown: number;
  elapsed: number;
  distance: number;
  speed: number;
  x: number;
  lean: number;
  boost: number;
  boosting: boolean;
  bump: number;
  bumpLockout: number;
  shake: number;
  notice: string;
  noticeTime: number;
  place: number;
  rivals: Rival[];
};

export type RaceStatus = Pick<
  Race,
  'phase' | 'countdown' | 'distance' | 'place' | 'boost' | 'boosting' | 'elapsed' | 'notice'
> & { kmh: number };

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
  return { accelerate: false, brake: false, left: false, right: false, boost: false, bump: false };
}

export function createRace(phase: 'ready' | 'countdown' = 'ready'): Race {
  return {
    phase,
    countdown: 3,
    elapsed: 0,
    distance: 0,
    speed: 0,
    x: -0.1,
    lean: 0,
    boost: 1,
    boosting: false,
    bump: 0,
    bumpLockout: 0,
    shake: 0,
    notice: '',
    noticeTime: 0,
    place: RIDER_COUNT,
    rivals: grid.map((rival) => ({ ...rival, x: rival.lane, stagger: 0 })),
  };
}

export function readStatus(race: Race): RaceStatus {
  return {
    phase: race.phase,
    countdown: Math.ceil(race.countdown),
    distance: race.distance,
    kmh: Math.round(race.speed * 3.6),
    place: race.place,
    boost: race.boost,
    boosting: race.boosting,
    elapsed: race.elapsed,
    notice: race.notice,
  };
}

export function trackCenter(distance: number): number {
  return 104 * Math.sin(distance / 230 + 0.25) + 28 * Math.sin(distance / 86 + 0.62);
}

export function trackHeading(distance: number): number {
  return (104 / 230) * Math.cos(distance / 230 + 0.25)
    + (28 / 86) * Math.cos(distance / 86 + 0.62);
}

function announce(race: Race, message: string) {
  race.notice = message;
  race.noticeTime = 1.1;
}

export function advanceRace(race: Race, input: Controls, dt: number) {
  if (race.phase === 'countdown') {
    race.countdown = Math.max(0, race.countdown - dt);
    if (race.countdown === 0) {
      race.phase = 'racing';
      announce(race, 'GO!');
    }
    input.bump = false;
    return;
  }
  if (race.phase !== 'racing') return;

  const ratio = race.speed / TOP_SPEED;
  const steer = Number(input.right) - Number(input.left);
  race.elapsed += dt;
  race.bump = Math.max(0, race.bump - dt);
  race.bumpLockout = Math.max(0, race.bumpLockout - dt);
  race.shake = Math.max(0, race.shake - dt * 2.7);
  race.noticeTime = Math.max(0, race.noticeTime - dt);
  if (race.noticeTime === 0) race.notice = '';

  const bend = trackHeading(race.distance + 18) - trackHeading(race.distance);
  const steeringSpeed = steer * (0.35 + 0.77 * Math.min(1.2, ratio));
  race.x = clamp(race.x + (steeringSpeed - bend * ratio * 1.6) * dt, -1.44, 1.44);
  race.lean += (steer - race.lean) * Math.min(1, 9 * dt);

  race.boosting = input.boost && input.accelerate && !input.brake && race.boost > 0;
  const offRoad = Math.abs(race.x) > 1.03;
  const speedLimit = offRoad ? 43 : race.boosting ? BOOST_SPEED : TOP_SPEED;
  if (race.boosting) {
    race.boost = Math.max(0, race.boost - 0.31 * dt);
  } else if (!input.boost) {
    race.boost = Math.min(1, race.boost + 0.072 * dt);
  }

  if (input.brake) {
    race.speed = Math.max(0, race.speed - 32 * dt);
  } else if (race.speed > speedLimit) {
    race.speed = Math.max(speedLimit, race.speed - (offRoad ? 35 : 14) * dt);
  } else if (input.accelerate) {
    const acceleration = race.boosting ? 27 : 22 - 10 * ratio;
    race.speed = Math.min(speedLimit, race.speed + acceleration * dt);
  } else {
    race.speed = Math.max(0, race.speed - 5.7 * dt);
  }

  const previousDistance = race.distance;
  race.distance = Math.min(TRACK_LENGTH, race.distance + race.speed * dt);
  const finishFraction = race.distance === TRACK_LENGTH
    ? (TRACK_LENGTH - previousDistance) / (race.speed * dt)
    : 1;
  const tryBump = input.bump && race.bumpLockout === 0 && race.speed > 6;
  input.bump = false;
  if (tryBump) {
    race.bump = 0.29;
    race.bumpLockout = 0.58;
    announce(race, 'SHOVE');
  }

  let rivalsAhead = 0;
  for (const [index, rival] of race.rivals.entries()) {
    const previousRivalDistance = rival.distance;
    const weave = 0.19 * Math.sin(race.elapsed * (0.56 + index * 0.045) + index * 1.7);
    const rivalSpeed = Math.min(rival.speed, race.elapsed * 17) + 2.6 * Math.sin(race.elapsed * 0.9 + index);
    rival.stagger *= Math.max(0, 1 - dt * 2);
    rival.x = clamp(rival.x + (rival.lane + weave - rival.x + rival.stagger) * dt * 2.2, -1.2, 1.2);
    rival.distance += Math.max(0, rivalSpeed - 26 * Math.abs(rival.stagger)) * dt;

    const gap = rival.distance - race.distance;
    const side = rival.x - race.x;
    if (tryBump && gap > -3 && gap < 7 && Math.abs(side) < 0.72) {
      rival.stagger = side < 0 ? -0.92 : 0.92;
      race.boost = Math.min(1, race.boost + 0.17);
      race.shake = 0.3;
      announce(race, 'CLEAN BUMP');
    } else if (gap > -1.15 && gap < 3.3 && Math.abs(side) < 0.22 && race.shake === 0 && race.elapsed > 2) {
      race.speed *= 0.86;
      race.x = clamp(race.x + (side < 0 ? 0.12 : -0.12), -1.44, 1.44);
      race.shake = 0.65;
    }

    const rivalAtFinish = previousRivalDistance + (rival.distance - previousRivalDistance) * finishFraction;
    if (rivalAtFinish > race.distance) rivalsAhead += 1;
  }

  if (race.place > rivalsAhead + 1 && race.notice === '') announce(race, 'OVERTAKE');
  race.place = rivalsAhead + 1;
  if (race.distance === TRACK_LENGTH) {
    race.elapsed -= dt * (1 - finishFraction);
    race.phase = 'finished';
    race.boosting = false;
    race.notice = '';
  }
}
