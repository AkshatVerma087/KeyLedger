/*
  The three keys drawn in dots on the landing page. Each key is a grid of dots
  in three thin layers. One unit is about a fifth of the height of a key.
*/

const STEP = 0.076;
const LAYERS = [-0.15, 0, 0.15];
const TOP = -2.45;
const BOTTOM = 2.42;
const HEAD = 1.45; // the middle of the head is this far above the middle

// The canvas is this much larger than its place on every side, so dots can fly
// out of it.
export const EDGE = 60;

// By this time all dots have arrived. For a picture that does not move.
export const ARRIVED = 6;

const KEYS = [
  {
    // round
    isHead: (x, y) => {
      const radius = Math.hypot(x, y);
      return radius < 1 && radius > 0.5;
    },
    teeth: [
      { from: 1.3, to: 1.62, width: 0.78 },
      { from: 1.95, to: 2.4, width: 0.6 },
    ],
  },
  {
    // square
    isHead: (x, y) => {
      const side = Math.max(Math.abs(x), Math.abs(y));
      return side < 0.92 && side > 0.45 && Math.abs(x) + Math.abs(y) < 1.55;
    },
    teeth: [
      { from: 1.1, to: 1.4, width: 0.56 },
      { from: 1.6, to: 1.9, width: 0.82 },
      { from: 2.1, to: 2.4, width: 0.56 },
    ],
  },
  {
    // diamond
    isHead: (x, y) => {
      const distance = Math.abs(x) + Math.abs(y);
      return distance < 1.28 && distance > 0.62;
    },
    teeth: [{ from: 1.5, to: 2.4, width: 0.7 }],
  },
];

// Which key falls apart when it is revoked.
const REVOKED = 2;

// The dots of each key. a, b and c are random and make every dot move a little
// differently.
export function makeKeys() {
  return KEYS.map(({ isHead, teeth }) => {
    const dots = [];
    for (let y = TOP; y <= BOTTOM; y += STEP) {
      for (let x = -1.3; x <= 1.3; x += STEP) {
        const isHole = Math.hypot(x, y + HEAD) < 0.45 && Math.abs(x) < 0.3;
        const isShaft = Math.abs(x) < 0.21 && y > -0.62 && y < 2.4;
        const isTooth = teeth.some(
          ({ from, to, width }) => y > from && y < to && x > 0 && x < width,
        );
        if (isHole || !(isHead(x, y + HEAD) || isShaft || isTooth)) continue;
        for (const z of LAYERS) {
          dots.push({
            x,
            y,
            z,
            a: Math.random(),
            b: Math.random(),
            c: Math.random() * 2 * Math.PI,
          });
        }
      }
    }
    return dots;
  });
}

const between0And1 = (value) => Math.min(Math.max(value, 0), 1);
const slowDown = (value) => 1 - (1 - between0And1(value)) ** 3;

/*
  One picture.
  width, height  of the canvas, in CSS pixels
  time           in seconds, since the keys began to appear
  fall           0: the last key is whole, 1: it lies on the ground
  mouse          { x, y } on the canvas, or null. The dots make room for it.
  colours        { working, revoked }
*/
export function drawKeys(
  canvas,
  keys,
  { width, height, time, fall, mouse, colours },
) {
  const inner = width - 2 * EDGE;
  const unit = Math.min((height - 130) / 4.9, inner / 3 / 2.35);
  const middle = height / 2;
  const floor = middle + unit * BOTTOM;
  canvas.clearRect(0, 0, width, height);

  keys.forEach((dots, index) => {
    const falls = index === REVOKED ? fall : 0;
    const centre = EDGE + (inner * (index + 0.5)) / keys.length;
    const turn = Math.sin(time * 0.55 + index * 1.25) * 0.75;
    const cos = Math.cos(turn);
    const sin = Math.sin(turn);
    canvas.fillStyle = falls > 0.02 ? colours.revoked : colours.working;

    for (const dot of dots) {
      const depth = dot.z * cos - dot.x * sin;
      const near = 1 + depth * 0.16;
      let x = centre + (dot.x * cos + dot.z * sin) * unit * near;
      let y = middle + dot.y * unit * near;

      // The dots fly in from around the key.
      const arrived = slowDown((time - dot.a * 0.7) / 1.2);
      x += Math.cos(dot.c) * 190 * dot.b * (1 - arrived);
      y += (Math.sin(dot.c) * 190 * dot.b + 60) * (1 - arrived);

      // Requests travel down a working key as a band of brighter dots.
      const place = (dot.y - TOP) / 4.9 - time * 0.32 - index * 0.3;
      const fromBand = Math.abs((((place % 1) + 1) % 1) - 0.5);
      const band = (1 - Math.min(fromBand * 7, 1)) * (1 - falls);
      let alpha = (0.56 + depth * 0.4 + band * 0.55) * arrived;
      const size = 2 + band * 0.9;

      if (falls && dot.b > 0.16) {
        const dropped = between0And1(falls * 1.7 - dot.a * 0.7);
        y += (floor - 1 - dot.b ** 2 * 26 - y) * dropped ** 2;
        x += (dot.x * 0.2 + Math.cos(dot.c) * 0.4 * dot.a) * unit * dropped;
        alpha += 0.2 * dropped;
      } else if (falls) {
        alpha *= 1 - falls * 0.35;
      }

      if (mouse) {
        const away = Math.hypot(x - mouse.x, y - mouse.y);
        if (away < 70 && away > 0) {
          const push = ((1 - away / 70) * 20) / away;
          x += (x - mouse.x) * push;
          y += (y - mouse.y) * push;
        }
      }

      canvas.globalAlpha = between0And1(alpha);
      canvas.fillRect(x - size / 2, y - size / 2, size, size);
    }
  });
  canvas.globalAlpha = 1;
}
