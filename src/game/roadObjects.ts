import { Weapon, weapons } from './combat';
import type { Course } from './courses';

export type Traffic = {
  distance: number;
  x: number;
  speed: number;
  color: string;
};

export type RoadHazard = { distance: number; x: number; hit: boolean };
export type Pickup = { distance: number; x: number; weapon: Weapon; taken: boolean };

const carColors = ['#e8dfbd', '#8fabc3', '#bc5d52', '#a39aa9', '#d0a867'];
const hazardLanes = [0.08, -0.71, 0.68, -0.26, 0.42, -0.49];
const pickupLanes = [0.28, -0.28, 0.59, -0.56];

export function makeTraffic(index: number, origin: number, course: Course): Traffic {
  const oncoming = index % 3 !== 1;
  const speed = oncoming ? -(23 + (index % 5) + course.difficulty * 2) : 21 + index % 8;
  return {
    x: (oncoming ? -1 : 1) * (0.75 + ((index % 3) - 1) * 0.045),
    distance: origin + 325 + (index % 3) * 19,
    speed,
    color: carColors[index % carColors.length],
  };
}

export function makeHazards(course: Course): RoadHazard[] {
  const spacing = 297 - course.difficulty * 39;
  return Array.from({ length: Math.floor((course.length - 350) / spacing) + 1 }, (_, index) => ({
    distance: 360 + index * spacing,
    x: hazardLanes[(index + course.difficulty) % hazardLanes.length],
    hit: false,
  }));
}

export function makePickups(course: Course): Pickup[] {
  return Array.from({ length: Math.floor((course.length - 310) / 310) + 1 }, (_, index) => ({
    distance: 240 + index * 310,
    x: pickupLanes[(index + course.difficulty) % pickupLanes.length],
    weapon: weapons[(index + course.difficulty) % weapons.length],
    taken: false,
  }));
}
