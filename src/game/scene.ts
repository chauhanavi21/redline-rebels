import { strikes } from './combat';
import { Course, trackCenter, trackElevation, trackGrade, trackHeading } from './courses';
import { clamp, Race, ROAD_HALF, Swing } from './race';

export type Gradient = {
  from: [number, number];
  to: [number, number];
  stops: [number, string][];
};
export type Fill = string | Gradient;

export interface Painter {
  rect(x: number, y: number, width: number, height: number, fill: Fill): void;
  polygon(points: number[], fill: Fill): void;
  line(points: number[], color: string, width: number): void;
  ellipse(x: number, y: number, rx: number, ry: number, fill: Fill): void;
}

const gradient = (y: number, bottom: number, ...stops: [number, string][]): Gradient => ({
  from: [0, y], to: [0, bottom], stops,
});
const RIDER_DEPTH = 9.7;

function noise(index: number): number {
  const n = Math.sin(index * 78.233 + 31.416) * 43758.5453;
  return n - Math.floor(n);
}

const backPeaks = [
  [0, 0.391], [0.044, 0.377], [0.089, 0.31], [0.138, 0.34], [0.195, 0.306],
  [0.235, 0.366], [0.281, 0.39], [0.344, 0.319], [0.379, 0.334], [0.428, 0.28],
  [0.476, 0.333], [0.503, 0.348], [0.54, 0.396], [0.571, 0.363], [0.62, 0.332],
  [0.676, 0.368], [0.709, 0.355], [0.757, 0.38], [0.792, 0.355], [0.841, 0.342],
  [0.879, 0.282], [0.925, 0.316], [0.95, 0.373], [1, 0.336],
];

const mesas = [
  [-0.03, 0.354], [0.04, 0.338], [0.105, 0.343], [0.122, 0.374], [0.166, 0.387],
  [0.184, 0.442], [0.258, 0.441], [0.291, 0.422], [0.347, 0.431], [0.364, 0.459],
  [0.485, 0.477], [0.589, 0.467], [0.636, 0.438], [0.711, 0.439], [0.76, 0.397],
  [0.805, 0.39], [0.82, 0.352], [0.87, 0.336], [0.928, 0.337], [0.965, 0.356],
  [1.03, 0.362],
];

const palettes = {
  desert: { sky: ['#302846', '#7c4759', '#db8263', '#fac18a'], sun: ['#ffe9af', '#ffd18f', '#fc9b70'],
    ridges: ['#784c65', '#b16d75'], foreground: ['#50384e', '#774655', '#bd726b'], ground: ['#c17d65', '#a25a4b', '#67404b'] },
  forest: { sky: ['#273e54', '#53777e', '#a1b99d', '#e8cf9c'], sun: ['#fff4ce', '#ecdfa6', '#c9c195'],
    ridges: ['#5f7a75', '#91a28a'], foreground: ['#253e3a', '#496447', '#76845c'], ground: ['#879168', '#596646', '#333f31'] },
  mountain: { sky: ['#192a4c', '#405e85', '#8d9db5', '#ecba9a'], sun: ['#ffe5cd', '#e7bfd0', '#b7a7ce'],
    ridges: ['#6b7692', '#9d91a1'], foreground: ['#34394e', '#5a5668', '#877587'], ground: ['#9d8992', '#6a6575', '#3b4053'] },
};

function landscape(p: Painter, w: number, h: number, horizon: number, shift: number, clock: number, terrain: Course['terrain']) {
  const palette = palettes[terrain];
  p.rect(0, 0, w, horizon + 2, gradient(0, horizon,
    [0, palette.sky[0]], [0.33, palette.sky[1]], [0.68, palette.sky[2]], [1, palette.sky[3]]));

  for (let i = 0; i < 45; i++) {
    const x = noise(i) * w;
    const y = noise(i + 100) * h * 0.28;
    const radius = (0.4 + noise(i + 200) * 0.6) * h / 560;
    p.ellipse(x, y, radius, radius, i % 10 === 0 ? '#ffd9b69a' : '#e5a89351');
  }

  const sunX = w * 0.727 - shift * 0.24;
  const sunY = h * 0.257;
  const radius = h * 0.103;
  p.ellipse(sunX, sunY, radius * 1.53, radius * 1.53, '#ffad6717');
  p.ellipse(sunX, sunY, radius * 1.23, radius * 1.23, '#ffad6724');
  p.ellipse(sunX, sunY, radius, radius, gradient(sunY - radius, sunY + radius,
    [0, palette.sun[0]], [0.62, palette.sun[1]], [1, palette.sun[2]]));

  for (let i = 0; i < 15; i++) {
    const x = (noise(i + 310) * 1.27 - 0.11) * w - shift * 0.4 + Math.sin(clock * 0.05 + i) * h * 0.006;
    const y = h * (0.064 + noise(i + 418) * 0.33);
    const length = w * (0.032 + noise(i + 514) * 0.15);
    const thick = h * (0.003 + noise(i + 672) * 0.012);
    p.polygon([x, y, x + length * 0.43, y - thick, x + length, y - thick * 0.48,
      x + length * 0.85, y + thick * 0.42, x + length * 0.2, y + thick * 0.58],
    i % 3 === 0 ? '#eb9b8386' : '#643f5a5e');
  }

  p.polygon([-4, backPeaks[0][1] * h, ...backPeaks.flatMap(([x, y]) =>
    [x * w - shift * Math.sin(x * Math.PI) * 0.38, y * h]),
  w + 4, backPeaks[backPeaks.length - 1][1] * h, w + 4, horizon + 8, -4, horizon + 8],
  gradient(h * 0.27, horizon, [0, palette.ridges[0]], [1, palette.ridges[1]]));

  for (let i = 2; i < backPeaks.length - 1; i += 2) {
    const [x, y] = backPeaks[i];
    const summit = x * w - shift * Math.sin(x * Math.PI) * 0.38;
    p.polygon([summit, y * h, summit + w * 0.031, (y + 0.051) * h,
      summit + w * 0.072, horizon, summit - w * 0.019, horizon * 0.938,
      summit + w * 0.01, (y + 0.041) * h], terrain === 'mountain' ? '#e5d9cfb2' : i % 4 ? '#a4947d6e' : '#39335365');
  }

  p.polygon([...mesas.flatMap(([x, y]) => [w * x - shift * Math.sin(x * Math.PI) * 0.62, h * y]),
    w + 30, horizon + 10, -30, horizon + 10],
  gradient(h * 0.33, horizon, [0, palette.foreground[0]], [0.56, palette.foreground[1]], [1, palette.foreground[2]]));

  for (let i = 0; i < 25; i++) {
    const edge = i % 2 ? w : 0;
    const side = i % 2 ? -1 : 1;
    const y = h * (0.368 + noise(i + 786) * 0.102);
    const x = edge + side * w * noise(i + 890) * 0.17;
    const inset = w * (0.025 + noise(i + 944) * 0.11) * side;
    p.polygon([x, y, x + inset, y + h * 0.003, x + inset * 1.22, y + h * 0.009,
      x + inset * 0.23, y + h * 0.007], i % 3 ? '#e1b99150' : '#2d244363');
  }

  p.rect(0, horizon, w, h - horizon, gradient(horizon, h,
    [0, palette.ground[0]], [0.41, palette.ground[1]], [1, palette.ground[2]]));
}

type ProjectedPoint = { x: number; y: number; scale: number };
type Projection = (z: number) => ProjectedPoint;

function road(p: Painter, race: Race, w: number, h: number, horizon: number, project: Projection) {
  const { scale: groundScale } = project(1);
  const camHeight = 3.4;
  const depth = (y: number) => Math.min(570, camHeight * groundScale / (y - horizon));
  const roadEdge = ROAD_HALF;
  const corners = (a: ProjectedPoint, b: ProjectedPoint, left: number, right: number) => [
    a.x + left * a.scale, a.y, a.x + right * a.scale, a.y,
    b.x + right * b.scale, b.y + 0.7, b.x + left * b.scale, b.y + 0.7,
  ];

  const strips: { far: ProjectedPoint; near: ProjectedPoint; distance: number }[] = [];
  let crest = h + 10;
  // Estimate which road strips are hidden behind a closer hill, then paint the visible strips back to front.
  for (let y = h + 3; y > horizon + 1.5; y -= 3) {
    const far = depth(y);
    const near = depth(y + 3);
    const farPoint = project(far);
    const nearPoint = project(near);
    if (farPoint.y >= crest || farPoint.y >= nearPoint.y) continue;
    if (nearPoint.y > crest) {
      const fraction = (nearPoint.y - crest) / (nearPoint.y - farPoint.y);
      nearPoint.x += (farPoint.x - nearPoint.x) * fraction;
      nearPoint.scale += (farPoint.scale - nearPoint.scale) * fraction;
      nearPoint.y = crest;
    }
    strips.push({ far: farPoint, near: nearPoint, distance: race.distance + (near + far) * 0.5 });
    crest = farPoint.y;
  }

  for (let i = strips.length - 1; i >= 0; i--) {
    const { far: farPoint, near: nearPoint, distance } = strips[i];
    const alternating = Math.floor(distance / 9) % 2 === 0;
    const asphalt = alternating ? '#3b373e' : '#363239';
    const shoulder = alternating ? '#c7af92' : '#685d55';
    if (alternating) {
      p.polygon([0, farPoint.y, w, farPoint.y, w, nearPoint.y + 0.7, 0, nearPoint.y + 0.7], '#e6a37313');
    }
    p.polygon(corners(farPoint, nearPoint, -roadEdge - 0.78, roadEdge + 0.78), alternating ? '#67574f' : '#574e49');
    p.polygon(corners(farPoint, nearPoint, -roadEdge - 0.35, roadEdge + 0.35), shoulder);
    p.polygon(corners(farPoint, nearPoint, -roadEdge, roadEdge), asphalt);
    p.polygon(corners(farPoint, nearPoint, -roadEdge + 0.08, -roadEdge + 0.14), '#c2a496');
    p.polygon(corners(farPoint, nearPoint, roadEdge - 0.14, roadEdge - 0.08), '#c2a496');
    if (distance % 16 < 6.7) {
      p.polygon(corners(farPoint, nearPoint, -0.072, 0.072), '#e8bb86');
    }
    if (distance % 18 < 6.7) {
      const divider = roadEdge * 0.5;
      p.polygon(corners(farPoint, nearPoint, -divider - 0.062, -divider + 0.062), '#c2b7a7');
      p.polygon(corners(farPoint, nearPoint, divider - 0.062, divider + 0.062), '#c2b7a7');
    }
  }

  for (let i = 42; i >= 0; i--) {
    const slot = Math.floor(race.distance / 5) + i;
    const z = slot * 5 + noise(slot + 203) * 4 - race.distance;
    if (z < depth(h + 4) || z > 220) continue;
    const at = project(z);
    const side = noise(slot * 3) > 0.5 ? 1 : -1;
    const x = at.x + side * (roadEdge + 1 + noise(slot * 7) * 11) * at.scale;
    const length = at.scale * (0.21 + noise(slot + 800) * 0.82);
    p.polygon([x - length, at.y, x - length * 0.28, at.y - length * 0.23, x + length,
      at.y + length * 0.14, x - length * 0.18, at.y + length * 0.25], '#4e344654');
    p.line([x - length * 0.56, at.y - length * 0.04, x + length * 0.38, at.y - length * 0.04],
      '#eda46c59', Math.max(0.4, length * 0.05));
  }

  const finish = race.course.length - race.distance + RIDER_DEPTH;
  if (finish > depth(h + 4) && finish < 188) {
    const cell = roadEdge * 2 / 14;
    const far = project(finish + 1.5);
    const middle = project(finish + 0.75);
    const near = project(finish);
    for (let i = 0; i < 14; i++) {
      const left = -roadEdge + i * cell;
      p.polygon(corners(far, middle, left, left + cell), i % 2 ? '#eee3cf' : '#262029');
      p.polygon(corners(middle, near, left, left + cell), i % 2 ? '#262029' : '#eee3cf');
    }
  }
}

function pine(p: Painter, x: number, y: number, unit: number, tint: number) {
  const dark = tint > 0.35 ? '#293a33' : '#28343b';
  p.ellipse(x + 0.68 * unit, y, unit, unit * 0.12, '#252a3580');
  p.rect(x - unit * 0.055, y - unit * 2, unit * 0.11, unit * 2, '#51423f');
  for (let i = 0; i < 4; i++) {
    const top = y - unit * (3.1 - i * 0.51);
    const span = unit * (0.37 + i * 0.15);
    p.polygon([x, top, x + span, top + unit, x + span * 0.52, top + unit * 0.9,
      x - span, top + unit * 1.06], dark);
    p.polygon([x, top + unit * 0.11, x + span * 0.85, top + unit * 0.95,
      x - unit * 0.08, top + unit * 0.7], tint > 0.35 ? '#4f6250' : '#485460');
  }
}

function cactus(p: Painter, x: number, y: number, unit: number, tint: number) {
  const stalk = tint > 0.35 ? '#3e3b39' : '#514646';
  const edge = tint > 0.35 ? '#7d6350' : '#8b6459';
  p.ellipse(x + 0.36 * unit, y, unit * 0.72, unit * 0.12, '#49313b7f');
  p.line([x, y, x + unit * 0.04, y - unit * 1.48], stalk, unit * 0.18);
  p.line([x, y - unit * 0.52, x - unit * 0.37, y - unit * 0.63,
    x - unit * 0.42, y - unit * 1.09], stalk, unit * 0.135);
  p.line([x + unit * 0.03, y - unit * 0.78, x + unit * 0.35, y - unit * 0.9,
    x + unit * 0.39, y - unit * 1.23], stalk, unit * 0.13);
  p.line([x + unit * 0.046, y - unit * 0.082, x + unit * 0.082, y - unit * 1.44], edge, unit * 0.032);
}

function marker(p: Painter, x: number, y: number, unit: number, side: number) {
  p.ellipse(x + unit * 0.23, y, unit * 0.57, unit * 0.1, '#49313b85');
  p.rect(x - unit * 0.06, y - unit * 0.84, unit * 0.115, unit * 0.84, '#593c40');
  p.rect(x - unit * 0.41, y - unit, unit * 0.82, unit * 0.45, '#e2a26a');
  p.polygon([x + unit * 0.11 * side, y - unit * 0.94, x - unit * 0.16 * side, y - unit * 0.78,
    x + unit * 0.11 * side, y - unit * 0.61, x + unit * 0.22 * side, y - unit * 0.68,
    x + unit * 0.04 * side, y - unit * 0.78, x + unit * 0.22 * side, y - unit * 0.87], '#603b40');
}

function fallenBike(p: Painter, x: number, y: number, scale: number, color: string, timer: number) {
  const slide = clamp(timer / 2, 0, 1);
  const ground = y + scale * (11 - slide * 6);
  p.ellipse(x, ground, scale * 72, scale * 12, '#1c182582');
  p.ellipse(x - scale * 51, ground - scale * 3, scale * 16, scale * 9, '#171923');
  p.ellipse(x + scale * 15, ground - scale * 4, scale * 17, scale * 11, '#171923');
  p.polygon([x - 57 * scale, ground - 8 * scale, x - 36 * scale, ground - 23 * scale,
    x + 6 * scale, ground - 20 * scale, x + 20 * scale, ground - 7 * scale, x - 22 * scale, ground - 1 * scale], color);
  p.line([x + 52 * scale, ground - 13 * scale, x + 39 * scale, ground - 4 * scale,
    x + 24 * scale, ground - 7 * scale], '#242431', scale * 10);
  p.ellipse(x + 58 * scale, ground - 14 * scale, 9 * scale, 7 * scale, color);
  if (timer > 1.95) {
    p.line([x - scale * 30, ground - scale * 8, x - scale * 53, ground - scale * 32], '#ffd498', scale * 2.2);
    p.line([x - scale * 24, ground - scale * 6, x - scale * 22, ground - scale * 30], '#ffa366', scale * 2.5);
    p.line([x - scale * 18, ground - scale * 5, x - scale * 4, ground - scale * 19], '#ffe4ba', scale * 2);
  }
  if (timer > 1.2) {
    p.line([x - scale * 64, ground + scale * 6, x - scale * 93, ground + scale * 12], '#ffc075', scale * 2.3);
    p.line([x - scale * 52, ground + scale * 11, x - scale * 75, ground + scale * 19], '#ff9777', scale * 1.4);
  }
}

type RiderPose = {
  swing?: Swing | null;
  down?: number;
  weapon?: Race['weapon'];
  chainEquipped?: boolean;
};

function bike(p: Painter, x: number, y: number, scale: number, color: string, lean: number, boost: boolean,
  { swing = null, down = 0, weapon, chainEquipped }: RiderPose = {}) {
  if (down > 0) {
    fallenBike(p, x, y, scale, color, down);
    return;
  }
  const point = (u: number, v: number) => [x + (u - v * lean * 0.24) * scale, y + v * scale];
  const points = (coordinates: number[]) => {
    const output: number[] = [];
    for (let i = 0; i < coordinates.length; i += 2) output.push(...point(coordinates[i], coordinates[i + 1]));
    return output;
  };
  const polygon = (coordinates: number[], fill: Fill) => p.polygon(points(coordinates), fill);
  const line = (coordinates: number[], stroke: string, weight: number) => p.line(points(coordinates), stroke, scale * weight);
  const ellipse = (u: number, v: number, rx: number, ry: number, fill: Fill) => {
    const [cx, cy] = point(u, v);
    p.ellipse(cx, cy, rx * scale, ry * scale, fill);
  };

  ellipse(2, -2, 48, 9, '#1d182275');
  ellipse(2, -4, 30, 5, '#201923b0');
  polygon([-15,-48, 15,-48, 18,-19, 13,-5, 7,0, -8,0, -15,-7, -18,-20], '#1d1b23');
  polygon([-9,-43, 10,-43, 13,-17, 9,-5, -8,-5, -13,-16], '#34303b');
  line([-4,-37, -5,-12, -2,-5], '#59515a', 1.5);

  polygon([-27,-62, -17,-66, -13,-39, -21,-24, -30,-25, -31,-44], '#27232f');
  polygon([27,-62, 17,-66, 13,-39, 21,-24, 30,-25, 31,-44], '#27232f');
  polygon([-31,-50, -23,-53, -24,-30, -32,-27, -36,-32], '#77737b');
  polygon([31,-50, 23,-53, 24,-30, 32,-27, 36,-32], '#aaa0a1');
  line([-32,-50,-33,-34], '#c6b7ac', 2);
  line([32,-50,33,-34], '#e6c5a9', 2);
  ellipse(-30, -29, 4.9, 3.4, '#201e28');
  ellipse(30, -29, 4.9, 3.4, '#201e28');
  if (boost) {
    polygon([-34,-27, -26,-27, -26,4, -30,13, -33,1], '#f38e4da0');
    polygon([26,-27, 34,-27, 33,1, 30,13, 26,4], '#f38e4da0');
    polygon([-31,-26, -28,-26, -29,4], '#ffedac');
    polygon([28,-26, 31,-26, 29,4], '#ffedac');
  }

  if (weapon && swing?.strike !== weapon) {
    const club = weapon === 'club';
    line([36,-42, 49,-86], '#211c27', 9);
    line([37,-43, 49,-86], club ? '#a97957' : '#aeb6c3', club ? 6 : 4.5);
    ellipse(49, -86, 3.6, 3, club ? '#ebc294' : '#dee8e8');
    line([37,-56, 43,-55], '#3e3542', 3);
  }
  if (chainEquipped && swing?.strike !== 'chain') {
    ellipse(-42, -56, 9, 11, '#262937');
    for (let index = 0; index < 7; index += 1) {
      const angle = index * Math.PI * 2 / 7;
      const linkX = -42 + Math.cos(angle) * 7;
      const linkY = -56 + Math.sin(angle) * 9;
      ellipse(linkX, linkY, 3.4, 2.6, '#a4c4d4');
      ellipse(linkX, linkY, 1.75, 1.2, '#526075');
    }
  }

  polygon([-43,-91, -37,-96, -30,-87, -33,-74, -29,-62, -37,-58, -46,-72], '#24232d');
  polygon([43,-91, 37,-96, 30,-87, 33,-74, 29,-62, 37,-58, 46,-72], '#24232d');
  line([-34,-76,-39,-71,-35,-62], '#584758', 3);
  line([34,-76,39,-71,35,-62], '#76636b', 3);
  line([-50,-103,-44,-99,-36,-99], '#211e28', 4);
  line([50,-103,44,-99,36,-99], '#211e28', 4);
  ellipse(-48,-104,6,2.5,'#766579');
  ellipse(48,-104,6,2.5,'#a68985');

  polygon([-17,-119, 18,-119, 34,-114, 43,-102, 38,-84, 26,-82,
    24,-61, -25,-61, -26,-81, -39,-84, -43,-102, -35,-113], '#26232f');
  polygon([-35,-112, -18,-119, 15,-119, 32,-114, 40,-103, 33,-93, 22,-101,
    1,-107, -25,-100, -34,-91, -42,-102], '#454052');
  polygon([-33,-105, -24,-100, -35,-90, -40,-93, -42,-100], color);
  polygon([33,-105, 24,-100, 35,-90, 40,-93, 42,-100], color);
  polygon([-16,-101, 0,-107, 16,-101, 12,-76, 0,-70, -12,-76], '#332d3c');
  line([-21,-92,-21,-77,-14,-68], '#565063', 1.8);
  line([21,-92,21,-77,14,-68], '#57505b', 1.8);
  polygon([-9,-94, 1,-98, 9,-93, 6,-87, -7,-87], '#cecccb');
  polygon([-5,-93, 5,-94, 3,-90, -6,-90], '#3b3442');

  if (swing) {
    const direction = swing.side;
    const progress = 1 - swing.remaining / strikes[swing.strike].duration;
    const extension = Math.sin(progress * Math.PI);
    if (swing.strike === 'kick') {
      const knee = direction * (34 + extension * 28);
      const foot = direction * (43 + extension * 56);
      const height = -57 - extension * 17;
      if (extension > 0.3) {
        line([knee, height + 15, foot + direction * 11, height + 8, foot + direction * 27, height - 10], '#ff74468c', 6);
        line([foot - direction * 8, height + 10, foot + direction * 17, height + 4,
          foot + direction * 24, height - 6], '#ffc18b', 2.8);
      }
      line([direction * 22, -66, knee, height + 4, foot - direction * 8, height], '#221e2b', 19);
      line([direction * 24, -69, knee, height, foot - direction * 8, height - 3], '#635363', 11);
      polygon([foot - direction * 10, height - 9, foot + direction * 9, height - 11,
        foot + direction * 14, height - 7, foot + direction * 12, height + 2,
        foot - direction * 10, height + 5], '#211d28');
      line([foot - direction * 8, height - 7, foot + direction * 10, height - 8], '#d0ac98', 2.4);
      line([direction * 36,-102,direction * 45,-96,direction * 48,-101], '#332b39', 10);
    } else {
      const hand = direction * (50 + extension * 32);
      const handY = -110 + progress * 21;
      line([direction * 32,-104, direction * 49,-100, hand,handY], '#332b39', 11);
      line([direction * 34,-105, direction * 46,-101], color, 3);
      ellipse(hand, handY, 5, 5, '#5d4b58');
      if (swing.strike === 'chain') {
        const links = Array.from({ length: 11 }, (_, index) => {
          const fraction = index / 10;
          return [
            hand + direction * fraction * (25 + extension * 90),
            handY - Math.sin(fraction * Math.PI) * 21
              + fraction * Math.sin(progress * Math.PI * 2 - fraction * 2) * 32,
          ];
        });
        line(links.flat(), '#283248', 6);
        for (const [index, [linkX, linkY]] of links.entries()) {
          ellipse(linkX, linkY, index % 2 ? 2.6 : 4.8, 3.3, '#b9d4e4');
          if (index % 2 === 0) ellipse(linkX, linkY, 2.6, 1.4, '#44556a');
        }
        const [tipX, tipY] = links[links.length - 1];
        line([tipX, tipY - 9, tipX + direction * 6, tipY, tipX, tipY + 9], '#a9eff5c4', 2.3);
      } else if (swing.strike === 'club' || swing.strike === 'pipe') {
        const club = swing.strike === 'club';
        const tipX = hand + direction * (28 + extension * 17);
        const tipY = handY - 35 + progress * 53;
        line([tipX - direction * 9, tipY - 20, tipX, tipY, tipX - direction * 3, tipY + 16], '#f7be7c82', 4.5);
        line([hand - direction * 9, handY + 5, tipX, tipY], '#25232f', 10);
        line([hand, handY, tipX, tipY], club ? '#bd9468' : '#c1bdc6', club ? 6.8 : 5);
        ellipse(tipX, tipY, 4.8, 3.6, club ? '#e9bf91' : '#f3e8d9');
      }
    }
    line([-direction * 36,-102,-direction * 45,-96,-direction * 48,-101], '#332b39', 10);
  } else {
    line([-36,-102,-45,-96,-48,-101], '#332b39', 10);
    line([36,-102,45,-96,48,-101], '#332b39', 10);
  }

  polygon([-22,-127,-21,-143,-13,-152,4,-155,17,-148,23,-135,
    21,-121,14,-113,-9,-113,-19,-119], '#271e2b');
  polygon([-20,-128,-19,-142,-12,-151,4,-153,14,-147,18,-137,
    15,-121,9,-118,-11,-117,-18,-122], color);
  polygon([-13,-148,0,-153,10,-149,14,-140,8,-132,-8,-134,-15,-139], '#fff1cd4c');
  polygon([18,-141,23,-134,21,-122,14,-115,6,-116,14,-127], '#422e405f');
  line([-12,-119,6,-118,15,-123], '#ffe2b989', 1.4);
  line([-19,-132,-17,-125,-12,-123], '#2d2632', 2.8);

  polygon([-30,-65,-17,-76,16,-76,29,-67,26,-51,17,-43,-17,-43,-27,-48], '#1f1b28');
  polygon([-28,-64,-16,-72,16,-72,27,-64,23,-55,-22,-55], color);
  polygon([-17,-70,14,-70,21,-66,-22,-65], '#ffe1b478');
  polygon([-23,-57,23,-57,19,-48,-19,-48], '#582b3d');
  polygon([-17,-55,17,-55,14,-50,-14,-50], '#ff684d');
  line([-13,-53,13,-53], '#ffd097', 1.8);
  polygon([-9,-45,9,-45,8,-38,-8,-38], '#a8a1a3');
  p.line(points([-5,-42,5,-42]), '#38333d', scale);
}

function car(p: Painter, x: number, y: number, unit: number, paint: string, front: boolean, police = false, clock = 0) {
  const shape = (points: number[], fill: string) => p.polygon(
    points.map((coordinate, index) => index % 2 ? y + coordinate * unit : x + coordinate * unit),
    fill,
  );
  p.ellipse(x, y, unit * 1.07, unit * 0.18, '#242131a6');
  shape([-0.92,-0.5, 0.92,-0.5, 0.84,0.03, 0.54,0.03, 0.52,-0.11,
    -0.52,-0.11, -0.54,0.03, -0.84,0.03], '#201e28');
  shape([-0.98,-0.44, -0.98,-0.8, -0.63,-0.95, -0.43,-1.38, 0.47,-1.38,
    0.68,-0.96, 0.98,-0.82, 0.98,-0.44, 0.85,-0.18, -0.86,-0.18], paint);
  shape([-0.56,-0.95, -0.38,-1.3, 0.42,-1.3, 0.59,-0.95], '#343543');
  shape([-0.51,-0.98, -0.38,-1.26, 0.01,-1.26, -0.19,-0.98], '#858998');
  shape([-0.87,-0.49, 0.87,-0.49, 0.78,-0.26, -0.8,-0.26], '#493d46');
  const lamps = front ? '#fff3b4' : '#ff644e';
  p.rect(x - unit * 0.82, y - unit * 0.67, unit * 0.3, unit * 0.14, lamps);
  p.rect(x + unit * 0.52, y - unit * 0.67, unit * 0.3, unit * 0.14, lamps);
  p.rect(x - unit * 0.16, y - unit * 0.4, unit * 0.32, unit * 0.12, '#dccbb2');
  if (police) {
    const flash = Math.floor(clock * 8) % 2 === 0;
    p.ellipse(x + (flash ? -0.31 : 0.31) * unit, y - unit * 1.49, unit * 0.55, unit * 0.28,
      flash ? '#ff475b5e' : '#4c9eff64');
    p.rect(x - unit * 0.46, y - unit * 1.56, unit * 0.43, unit * 0.16, flash ? '#ff6373' : '#953f54');
    p.rect(x + unit * 0.03, y - unit * 1.56, unit * 0.43, unit * 0.16, flash ? '#315d9f' : '#62baff');
  }
}

export function drawScene(p: Painter, race: Race, w: number, h: number, clock: number) {
  const hero = race.phase === 'ready';
  const unit = h / 560;
  const horizon = h * 0.486;
  const focal = 740 * unit;
  const center = w * (hero ? 0.59 : 0.5);
  const cameraLean = race.x * ROAD_HALF * 0.76;
  const shake = Math.sin(clock * 64) * race.shake * 5 * unit;
  const { course } = race;
  const heading = trackHeading(race.distance, course);
  const position = trackCenter(race.distance, course);
  const elevation = trackElevation(race.distance, course);
  const grade = trackGrade(race.distance, course);
  const project: Projection = (z) => {
    const scale = focal / z;
    const bend = trackCenter(race.distance + z, course) - position - z * heading;
    const ahead = z - RIDER_DEPTH;
    const elevationChange = trackElevation(race.distance + ahead, course) - elevation - ahead * grade;
    const pitch = clamp(-elevationChange * scale, -h * 0.082, h * 0.13);
    return { x: center + (bend - cameraLean) * scale + shake, y: horizon + scale * 3.4 + pitch, scale };
  };

  landscape(p, w, h, horizon, heading * unit * 70 + race.x * unit * 13, clock, course.terrain);
  road(p, race, w, h, horizon, project);

  const objects: { z: number; draw: () => void }[] = [];
  const plant = course.terrain === 'desert' ? cactus : pine;
  const firstSlot = Math.floor(race.distance / 18);
  for (let slot = firstSlot; slot < firstSlot + 18; slot++) {
    const z = slot * 18 + 13 + noise(slot + 61) * 4 - race.distance;
    if (z < 6.5) continue;
    const at = project(z);
    const side = slot % 2 === 0 ? 1 : -1;
    const spread = 1.1 + noise(slot * 3 + 55) * 3.2;
    const x = at.x + side * (ROAD_HALF + spread) * at.scale;
    objects.push({ z, draw: () => {
      if (slot % 4 === 1) marker(p, x, at.y, at.scale * 1.2, side);
      else plant(p, x, at.y, at.scale * (0.62 + noise(slot) * 0.66), noise(slot + 83));
    } });
    if (slot % 3 === 0) {
      const other = at.x - side * (ROAD_HALF + 2.8 + noise(slot) * 3) * at.scale;
      objects.push({ z, draw: () => plant(p, other, at.y, at.scale * 0.81, 0.19) });
    }
  }

  for (const rival of race.rivals) {
    const z = rival.distance - race.distance + RIDER_DEPTH;
    if (z < 5.5 || z > 350) continue;
    const at = project(z);
    const scale = at.scale / 90;
    const x = at.x + rival.x * ROAD_HALF * at.scale;
    const lean = clamp(rival.stagger * 1.3 + Math.sin(clock * 1.3 + rival.lane * 8) * 0.07, -1, 1);
    objects.push({ z, draw: () => bike(p, x, at.y, scale, rival.color, lean, false, rival) });
  }
  for (const traffic of race.traffic) {
    const z = traffic.distance - race.distance + RIDER_DEPTH;
    if (z < 5.5 || z > 390) continue;
    const at = project(z);
    const x = at.x + traffic.x * ROAD_HALF * at.scale;
    objects.push({ z, draw: () => car(p, x, at.y, at.scale, traffic.color, traffic.speed < 0) });
  }
  if (race.police) {
    const z = race.police.distance - race.distance + RIDER_DEPTH + 7;
    if (z >= 5.5) {
      const at = project(z);
      const x = at.x + race.police.x * ROAD_HALF * at.scale;
      objects.push({ z, draw: () => car(p, x, at.y, at.scale, '#acaebb', false, true, clock) });
    }
  }
  for (const pickup of race.pickups) {
    const z = pickup.distance - race.distance + RIDER_DEPTH;
    if (pickup.taken || z < 6 || z > 200) continue;
    const at = project(z);
    const x = at.x + pickup.x * ROAD_HALF * at.scale;
    const s = at.scale * 0.39;
    const y = at.y - s * (1.8 + Math.sin(clock * 5) * 0.32);
    objects.push({ z, draw: () => {
      const chain = pickup.weapon === 'chain';
      p.ellipse(x, at.y, s * 1.58, s * 0.26, '#e5a8676d');
      p.polygon([x, y - s, x + s, y, x, y + s, x - s, y], chain ? '#b9e8f0' : '#ffd28d');
      if (chain) {
        p.ellipse(x - s * 0.21, y + s * 0.14, s * 0.32, s * 0.23, '#394a62');
        p.ellipse(x + s * 0.21, y - s * 0.14, s * 0.32, s * 0.23, '#394a62');
        p.ellipse(x - s * 0.21, y + s * 0.14, s * 0.18, s * 0.09, '#b9e8f0');
        p.ellipse(x + s * 0.21, y - s * 0.14, s * 0.18, s * 0.09, '#b9e8f0');
      } else {
        p.line([x - s * 0.42, y + s * 0.28, x + s * 0.39, y - s * 0.35], '#4b3440', Math.max(0.8, s * 0.24));
      }
    } });
  }
  objects.sort((a, b) => b.z - a.z);
  for (const object of objects) object.draw();

  const rider = project(RIDER_DEPTH);
  const playerX = rider.x + race.x * ROAD_HALF * rider.scale;
  const playerY = rider.y - unit * 10 + (race.phase === 'racing' ? Math.sin(clock * 22) * unit * 1.2 : 0);
  bike(p, playerX, playerY, unit * (hero ? 1.34 : 1.14), race.bike.color, race.lean, race.boosting, race);

  const speedRatio = race.speed / race.bike.topSpeed;
  if (speedRatio > 0.74) {
    for (let i = 0; i < (race.boosting ? 27 : 11); i++) {
      const progress = (clock * (0.65 + noise(i + 50) * 0.8) + noise(i * 2 + 85)) % 1;
      const side = i % 2 ? -1 : 1;
      const x = center + side * w * progress * (0.33 + noise(i + 134) * 0.34);
      const y = horizon + h * progress * (0.18 + noise(i + 300) * 0.39);
      const trail = h * (0.013 + progress * 0.063);
      p.line([x, y, x + side * trail, y + trail * 0.39], race.boosting ? '#ffe0af75' : '#fbe0ba2b', unit);
    }
  }
  if (hero) {
    p.rect(0, 0, w, h, {
      from: [0, h / 2], to: [w * 0.76, h / 2],
      stops: [[0, '#211722de'], [0.34, '#211722a1'], [0.65, '#21172240'], [1, '#21172200']],
    });
  }
}
