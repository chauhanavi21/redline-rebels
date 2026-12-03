export const COURSES = [
  { name: 'Dustline Pass', region: 'Desert highway', terrain: 'desert', length: 3200, curves: 1, hills: 0.65, difficulty: 0, pursuitAt: 1240 },
  { name: 'Timber Run', region: 'Forest backroad', terrain: 'forest', length: 3900, curves: 1.19, hills: 1.1, difficulty: 1, pursuitAt: 960 },
  { name: 'Summit Cut', region: 'Mountain highway', terrain: 'mountain', length: 4700, curves: 1.36, hills: 1.55, difficulty: 2, pursuitAt: 760 },
] as const;

export type Course = typeof COURSES[number];

export const BIKES = [
  { name: 'Street Twin', price: 0, topSpeed: 65, acceleration: 22, handling: 1, color: '#fa6049' },
  { name: 'Vortex 750', price: 1050, topSpeed: 71, acceleration: 24, handling: 1.09, color: '#48c1ba' },
  { name: 'Apex 1000', price: 2150, topSpeed: 78, acceleration: 27, handling: 1.15, color: '#f5ba46' },
] as const;

export type Bike = typeof BIKES[number];

export function trackCenter(distance: number, course: Course): number {
  const d = distance * course.curves;
  return 104 * Math.sin(d / 230 + 0.25) + 28 * Math.sin(d / 86 + 0.62);
}

export function trackHeading(distance: number, course: Course): number {
  const d = distance * course.curves;
  return course.curves * ((104 / 230) * Math.cos(d / 230 + 0.25)
    + (28 / 86) * Math.cos(d / 86 + 0.62));
}

export function trackElevation(distance: number, course: Course): number {
  return course.hills * (14 * Math.sin(distance / 162 + 0.65) + 5 * Math.sin(distance / 57));
}

export function trackGrade(distance: number, course: Course): number {
  return course.hills * ((14 / 162) * Math.cos(distance / 162 + 0.65)
    + (5 / 57) * Math.cos(distance / 57));
}
