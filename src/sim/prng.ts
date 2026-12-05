export class SeededRNG {
  private state: number;

  constructor(seed: number) {
    this.state = (seed >>> 0) || 1;
  }

  next(): number {
    let t = (this.state += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  gaussian(mean = 0, std = 1): number {
    const u1 = Math.max(1e-12, this.next());
    const u2 = this.next();
    const z0 = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
    return mean + z0 * std;
  }
}

export interface StepNoise {
  ambient: number;
  load: number;
  cmd: number;
  press: number;
  flow: number;
  temp: number;
  vib: number;
  trap: number;
}

export function generateNoiseSequence(seed: number, steps: number): StepNoise[] {
  const rng = new SeededRNG(seed);
  const seq: StepNoise[] = [];
  for (let t = 0; t < steps; t++) {
    seq.push({
      ambient: rng.gaussian(0, 0.35),
      load: rng.gaussian(0, 0.015),
      cmd: rng.gaussian(0, 0.012),
      press: rng.gaussian(0, 1.1),
      flow: rng.gaussian(0, 0.85),
      temp: rng.gaussian(0, 0.45),
      vib: rng.gaussian(0, 0.14),
      trap: rng.gaussian(0, 2.2),
    });
  }
  return seq;
}
