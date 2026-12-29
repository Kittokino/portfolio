import { track } from '../../lib/track';
// Fireworks (the November theme, called Diwali for now): a quiet night sky with fireworks. One theme, one random show:
// no two sessions look alike.
//
// Five kinds, each a family drawn fresh from random traits (so none is a fixed picture). Each is built to be told apart
// by what an expert looks for: the shape, how the sparks move after the break, the trails, the colour and the sound.
//   Peony          a round ball of crisp dots: no trails, no droop, two colours, a different-coloured core. The smallest.
//   Chrysanthemum  the grand one: very large, long trails that curl down at the tips, glittering stars between the flares.
//   Brocade        very many fine gold sparks; the burst keeps its round shape, then droops late and thick, with twinkling tails.
//   Kamuro         a few thick saffron streaks that start to fall at once, ending in small secondary crackles.
//   Farfalle       two layers: a bold, symmetric outer shell and a quieter inner set that opens a beat later, with glitter.
// Nothing is ever drawn rising from the bottom (a spiral was tried and dropped). A slow wind carries the sparks along.
// Sound is made by the picture itself (see audio.ts, fx): a mild thud when a shell leaves, then a deep, rounded boom
// a little after each burst, every Kamuro pop heard, a second boom for the Farfalle's inner layer.
//
// The mouse is not explained to the visitor. A click drops a random firework where the pointer is; five quick clicks
// make the fifth one a Chrysanthemum. The wheel zooms the sky in toward the pointer (the engine does that, see `gestures`).
// Nothing follows the pointer.
import type { Frame, Theme } from '../engine';
import { mixRgba, rgba, type Palette } from '../palettes';
import { drawLantern, skyMirror } from './lantern-art';

export type Kind = 'peony' | 'brocade' | 'kamuro' | 'chrysanthemum' | 'farfalle' | 'strobe' | 'peonystrobe';

/** The Strobe: a ring of equal dots, then a big silver ball of twinkling stars that dies out from the outside in. */
interface StrobeData {
	ring: number; // how many dots in the first ring
	/** Version 2 opening: soft overlapping patches of silver light, like light through smoke (dx, dy: where, k: how big, ph: flicker). */
	smoke: { dx: number; dy: number; k: number; ph: number; sp: number; tau: number; fr: number; ox: number; oy: number }[];
	stars: { x: number; y: number; b: number; d: number; f: number; ph: number; sz: number; gold: boolean }[]; // position (px from the centre), birth and death (s), blink rate (Hz), phase, size
}
type Mode = 'one' | 'two' | 'shift';

interface Spark {
	a: number; // direction
	s: number; // how far it travels, as a share of the burst's reach
	ph: number; // its own phase, for wobble, blink and pops
	jit: number; // its own speed
	life: number; // the share of the burst's life this spark lasts (uneven, so they vanish at different moments)
	hue: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15;
	split: boolean;
	pop: number; // when (as a share of the life) it ends in a small crackle, or 0
	star: boolean; // a glittering star between the flares, not a flare
	delay: number; // the share of the life before it opens (the Farfalle's inner layer)
	dim: number; // 1, or less for a muted spark
	k: number; // its own drag: a little more or less than the others
	// the Kamuro's secondary crackle (all different): how many tiny flares, how far they spread, how long it lasts
	pn: number;
	pr: number; // as a share of the burst's reach
	pw: number; // as a share of the burst's life
	wf: number; // how fast its path wiggles along its length (version 2 of the Farfalle and the Chrysanthemum)
	head?: boolean; // version 3 Chrysanthemum: a round glowing head that keeps burning and falls (it does not dim fast like a streak head)
}

interface Burst {
	x: number;
	y: number;
	age: number;
	dur: number;
	R: number;
	kind: Kind;
	sparks: Spark[];
	droop: number;
	dpow: number; // how late the droop starts: higher is later
	squash: number;
	skew: number;
	mode: Mode;
	size: number;
	trail: number; // how many fainter dots follow each spark
	tstep: number; // how far apart they are
	blink: boolean;
	cs: number; // how fast the colour ages toward white (lower stays golden longer)
	fp: number; // how the light fades: higher keeps it bright longer, then drops
	drag: number; // how hard the air slows the sparks: higher is a faster break and a longer, slower drift (1 is the usual)
	// Streaks (version 2 of the Farfalle and the Chrysanthemum): the head dims fast, and the path it drew stays as a faint line
	// that fades with age, wiggles gently, and comes apart into embers that go out one by one and fall.
	streak: boolean;
	tau: number; // how long the line behind the head lasts (as a share of the life); bigger lasts longer
	headTau: number; // how fast the head dims (as a share of the life); smaller dims faster
	wob: number; // the wiggle, as a share of how far the spark has travelled
	wobPow: number; // 0: the wiggle is the same all along the path; 2: it grows toward the end of the life (the Brocade's dying shimmer)
	lift: number; // sparks rise before they weep: how high, as a share of the reach (the Brocade's willow arc); 0 for none
	strobe?: StrobeData; // only the Strobe has this; it is drawn by drawStrobe, not by the usual spark code
	ember: number; // how far back (as a share of the life) the path still has embers
	crinkle: number; // version 3 Chrysanthemum: size of the fine crinkle in the trail (0 = none); see CRINKLE
	crFreq: number; // how fine the crinkle is (radians per unit of the path)
	bead: number; // from this share of the life, the continuous line gives way to separate beads of light (0 = never)
	shift: boolean; // the colour moves silver, pink, amber over the life, with a warm haze
	bend: number; // version 3 Brocade: each streak bends a little sideways as it brakes (share of the reach travelled; the side is random)
	tint: number; // the Peony with strobe and the strict Peony: which colour group the round dots take (5 amber, 6 red, 7 violet, 8 green, 9 blue, 10 magenta)
	/** The Peony with strobe: a core of still white stars that blink (px from the centre, birth and death in s, blink rate in Hz, phase, size). */
	pistil?: { x: number; y: number; b: number; d: number; f: number; ph: number; sz: number }[];
	gx: number; // the wind's total push when the burst was born
	gy: number;
	t0: number; // the animation time when it was born
}

interface Shell {
	smoke?: boolean;
	strict?: boolean;
	scale?: number;
	tint?: number;
	loud?: number;
	x: number;
	y: number;
	age: number;
	dur: number;
	kind: Kind;
}

interface Plan {
	/** The finale: one of the extra core bursts (dropped when the frame rate is low), and a burst that leaves smoke. */
	core?: boolean;
	smoke?: boolean;
	/** The cascade (the arc): a Peony that is always the strict form. */
	strict?: boolean;
	/** The cascade: the size of the burst against a normal one (the middle ones are bigger than the ones at the sides), */
	scale?: number;
	/** The cascade: the seconds from launch to burst (the show uses LEAD), the colour group of a Brocade, and a loudness factor. */
	lead?: number;
	tint?: number;
	loud?: number;
	at: number;
	kind: Kind;
	x: number;
	y: number;
}

const LEAD = 1.6; // from the thud of the launch to the burst; the twinkle shows only in the last part
const TWINKLE = 0.55;
const STEPS = 16;
/**
 * How far a spark has travelled (0 to 1) after u of its life. Real sparks leave fast and are slowed by the air, so this is
 * exponential drag: a quick break, then a long, slow drift (k varies a little from spark to spark).
 */
const DRAG = 3.2;
const ease = (u: number, k = 1) => {
	const K = DRAG * k;
	return (1 - Math.exp(-K * Math.min(1, Math.max(0, u)))) / (1 - Math.exp(-K));
};
const rnd = (a: number, b: number) => a + (b - a) * Math.random();
/** A steady pseudo-random number from 0 to 1 for a pair of numbers (the same pair always gives the same number). */
const hash = (a: number, b: number) => {
	const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
	return s - Math.floor(s);
};
const TAU = Math.PI * 2;
/**
 * When the Strobe is heard (seconds after its burst): a tick as every third star appears and every fifth goes out (the first
 * version), and, since 22 Nov 2026, a tick at some of the blinks of every fifth star all through its life, so the sound lasts
 * as long as the sparkles do (before, the ticks fell silent in the middle and at the end while stars were still blinking).
 */
function strobeTicks(st: StrobeData): number[] {
	const out: number[] = [];
	st.stars.forEach((star, i) => {
		if (i % 3 === 0) out.push(star.b);
		if (i % 5 === 0) out.push(star.d);
		if (i % 5 === 1) {
			// the blink peaks where 0.5 + 0.5 sin(TAU f s + ph) is at its top: s = (PI / 2 - ph) / (TAU f) + k / f
			const P = 1 / star.f;
			const s0 = ((((Math.PI / 2 - star.ph) / TAU) * P) % P + P) % P;
			for (let t = s0 + P * Math.ceil((star.b - s0) / P); t < star.d + 0.3; t += P) {
				if (hash(i + 1, Math.round(t * 50)) < 0.3) out.push(t);
			}
		}
	});
	return out.sort((a, b) => a - b);
}

/** The reach of a typical burst of each kind, as a share of the window's shorter side (the means of the ranges in makeBurst). */
const NOMINAL: Record<Kind, number> = { peony: 0.1875, peonystrobe: 0.225, brocade: 0.2025, kamuro: 0.2125, farfalle: 0.26, chrysanthemum: 0.47, strobe: 0.22 };

const SIZE: Record<Kind, number> = { peonystrobe: 0.4, peony: 0.3, brocade: 0.35, kamuro: 0.55, farfalle: 0.6, chrysanthemum: 1, strobe: 0.7 };

/** Pick one of the keys by weight, never the one given as `not`. */
/** A weighted choice from [value, weight] pairs. */
const choose = (pairs: [number, number][]): number => {
	let r = Math.random() * pairs.reduce((a, p) => a + p[1], 0);
	for (const [v, wgt] of pairs) {
		r -= wgt;
		if (r <= 0) return v;
	}
	return pairs[pairs.length - 1][0];
};

function pick<T extends string>(weights: Record<T, number>, not?: T): T {
	const keys = (Object.keys(weights) as T[]).filter((k) => k !== not);
	let r = Math.random() * keys.reduce((s, k) => s + weights[k], 0);
	for (const k of keys) {
		r -= weights[k];
		if (r <= 0) return k;
	}
	return keys[keys.length - 1];
}

/** Options for the lab page (a temporary preview that shows one kind on its own). The page itself never sets them. */
export interface FireworksOptions {
	/** Show only this kind, again and again, and nothing else. */
	only?: Kind;
	/** Seconds between two shells of that kind: from, to. */
	gap?: [number, number];
	/**
	 * Which version of the kinds to draw. The lab page keeps the older versions so that a change can be seen before and after.
	 * 1 = as Supreo graded them on the morning of 21 Nov 2026; 2 = the changes of 21 Nov (the current version, and the one the
	 * Zen page always uses). A change that only applies to version 2 must be switched on only when `legacy` is false.
	 */
	version?: number;
}

/**
 * The Chrysanthemum version 3 controls (adjustable here). Change a number and reload the lab page.
 * size: how far the trail strays sideways (1 = the first setting); fineness: how short each crinkle is (higher = finer);
 * beadFrom: the share of its life after which the line breaks into separate beads of light.
 */
export const CRINKLE = { size: 1, fineness: 1, beadFrom: 0.5 };

/**
 * How many more main streaks the Kamuro (version 3) has than the original 28 to 38. Steps so far: 1.05, then 1.05 x 1.1, then
 * 1.05 x 1.1 x 1.05 (about 34 to 46). On 22 Nov 2026 another 10 % was added on trial; to go back, use 1.05 * 1.1 * 1.05.
 */
const KAMURO_DENSITY = 1.05 * 1.1 * 1.05 * 1.1;

/** The current version of the fireworks (see FireworksOptions.version). */
export const FIREWORKS_VERSION = 3;

export function fireworks(opts: FireworksOptions = {}): Theme {
	const ver = opts.version ?? FIREWORKS_VERSION;
	const legacy = ver < 2; // an older version, kept for the before-and-after on the lab page
	let w = 0;
	let h = 0;
	let shells: Shell[] = [];
	let bursts: Burst[] = [];
	let queue: Plan[] = [];
	let gx = 0; // the wind's total push so far
	let gy = 0;
	/**
	 * The wind's total push at animation time t: a slow, changing breeze. It is a formula (not a running total) so a trail can
	 * ask where the wind was when each of its dots was made: the older dots stay where the wind carried them then, and the
	 * trails drift and bend with it.
	 */
	const windBase = (t: number): [number, number] => {
		const unit = Math.min(w, h) / 800;
		return [unit * 16 * (-Math.cos(t * 0.05) / 0.05 - (0.6 * Math.cos(t * 0.13 + 2)) / 0.13), unit * 4 * (-Math.cos(t * 0.07 + 1) / 0.07)];
	};
	// The wind setting (22 Nov 2026): 1 is Light (the wind the show always had), 2.5 Strong, 0 None. The gain changes smoothly, and
	// the push so far is kept in segments (each with its own gain), so changing it never makes anything jump and a trail can still
	// ask where the wind was when each of its dots was made.
	let windTarget = 1;
	let windGain = 1;
	let windSegT = 0;
	const windSegs: { t: number; g: number; bx: number; by: number }[] = [{ t: 0, g: 1, bx: 0, by: 0 }];
	const windAt = (t: number): [number, number] => {
		let i = windSegs.length - 1;
		while (i > 0 && windSegs[i].t > t) i--;
		const s = windSegs[i];
		const [x, y] = windBase(t);
		const [x0, y0] = windBase(s.t);
		return [s.bx + s.g * (x - x0), s.by + s.g * (y - y0)];
	};
let nextAt = -1;
	// A guard for the finale (26 Nov 2026): the average time of a frame. If it is long (under about 25 frames a second), the extra core
	// bursts of the finale that have not yet launched are dropped, and no more smoke is started, so that a slow device keeps the arch
	// and is not swamped. Adding ?noguard to the page address switches the guard off (for testing in a slow window).
	let emaDt = 0.017;
	const guardOn = !(typeof location !== 'undefined' && /[?&]noguard/.test(location.search));
	const slowNow = () => guardOn && emaDt > 0.04;
	let fade = 0;
	let ladiAt = 0;
	let swishAt = 0; // when the next swish of a rising rocket is due (sound only, in the gap between bursts)
	let lastLadi = -1e9;
	let silver: HTMLCanvasElement | null = null; // the Strobe's bright silver dot
	let goldStar: HTMLCanvasElement | null = null; // the Strobe's golden-yellow stars (a quarter of them, version 2)
	let lastMain: Kind | undefined;
	let lastX = 0.5;
	let lastGrand = -1e9; // when the last grand Chrysanthemum (the automatic one, or the five-click finale) began: the automatic one waits 30 s after it
	let lastFinale = -1e9; // when the last five-click finale began: only this one holds back the next finale (20 s), so an automatic Chrysanthemum does not block it
	let clicks: number[] = []; // times of recent clicks, in ms
	let lastClickBurst = -1e9;
	let lutKey = '';
	let luts: string[][] = [[], [], []];
	let sprites: HTMLCanvasElement[][] = [[], [], []];
	let spritesSharp: HTMLCanvasElement[][] = [];
	let bwRamp = false; // black and white: the colour shift is all white
	// the colour shift of the version 3 Chrysanthemum: silver, then pink and red, then amber (Supreo's reference frames)
	const RAMP: [number, number[]][] = [[0, [238, 241, 252]], [0.28, [250, 238, 232]], [0.5, [255, 125, 155]], [0.62, [255, 110, 130]], [0.8, [255, 175, 85]], [1, [255, 140, 55]]];
	const rampAt = (t: number): number[] => {
		for (let i = 1; i < RAMP.length; i++) {
			if (t <= RAMP[i][0]) {
				const k = (t - RAMP[i - 1][0]) / (RAMP[i][0] - RAMP[i - 1][0]);
				return RAMP[i][1].map((v, c) => Math.round(RAMP[i - 1][1][c] + (v - RAMP[i - 1][1][c]) * k));
			}
		}
		return RAMP[RAMP.length - 1][1];
	};

	/** A soft, round, glowing dot in the given colour, with a small white-hot core. Drawn once, then stamped. */
	/** A sharp sprite: a small, hard-edged bright dot with a white core and almost no halo (the Brocade's heads at the break). */
	const makeSharp = (css: string): HTMLCanvasElement => {
		const nums = (css.match(/[\d.]+/g) ?? ['255', '255', '255']).slice(0, 3).join(', ');
		const c = document.createElement('canvas');
		c.width = c.height = 32;
		const g = c.getContext('2d')!;
		const body = g.createRadialGradient(16, 16, 0, 16, 16, 16);
		body.addColorStop(0, `rgba(${nums}, 1)`);
		body.addColorStop(0.2, `rgba(${nums}, 1)`);
		body.addColorStop(0.3, `rgba(${nums}, 0.35)`);
		body.addColorStop(0.4, `rgba(${nums}, 0)`);
		g.fillStyle = body;
		g.fillRect(0, 0, 32, 32);
		const core = g.createRadialGradient(16, 16, 0, 16, 16, 4.5);
		core.addColorStop(0, 'rgba(255, 255, 255, 1)');
		core.addColorStop(1, 'rgba(255, 255, 255, 0)');
		g.fillStyle = core;
		g.fillRect(0, 0, 32, 32);
		return c;
	};

	const makeSprite = (css: string): HTMLCanvasElement => {
		const nums = (css.match(/[\d.]+/g) ?? ['255', '255', '255']).slice(0, 3).join(', ');
		const c = document.createElement('canvas');
		c.width = c.height = 32;
		const g = c.getContext('2d')!;
		const body = g.createRadialGradient(16, 16, 0, 16, 16, 16);
		// a tighter, crisper dot than before: bright in the middle, a short soft edge, little wide glow (the wide glow was
		// what stacked up into a white blob where sparks overlap)
		body.addColorStop(0, `rgba(${nums}, 1)`);
		body.addColorStop(0.22, `rgba(${nums}, 0.9)`);
		body.addColorStop(0.5, `rgba(${nums}, 0.18)`);
		body.addColorStop(1, `rgba(${nums}, 0)`);
		g.fillStyle = body;
		g.fillRect(0, 0, 32, 32);
		const core = g.createRadialGradient(16, 16, 0, 16, 16, 5);
		core.addColorStop(0, 'rgba(255, 255, 255, 0.8)');
		core.addColorStop(1, 'rgba(255, 255, 255, 0)');
		g.fillStyle = core;
		g.fillRect(0, 0, 32, 32);
		return c;
	};

	/** Each colour runs from itself to near-white. Black and white is all white. */
	const prepare = (p: Palette) => {
		if (lutKey === p.name) return;
		lutKey = p.name;
		const hues = [p.tip, p.tip2 ?? p.tip];
		luts = hues.map((hue) =>
			Array.from({ length: STEPS }, (_, i) => {
				const u = i / (STEPS - 1);
				if (hue === '#ffffff') return 'rgb(255, 255, 255)';
				return u < 0.45 ? mixRgba(hue, p.colors[0], u / 0.45, 1) : mixRgba(p.colors[0], p.colors[2], (u - 0.45) / 0.55, 1);
			}),
		);
		bwRamp = p.tip === '#ffffff';
		silver = null; // rebuilt in white, or in colour, whichever the palette now asks for
		goldStar = null;
		luts.push(
			Array.from({ length: STEPS }, (_, i) => {
				if (bwRamp) return 'rgb(255, 255, 255)';
				const c = rampAt(Math.min(1, i / ((STEPS - 1) * 0.92)));
				return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
			}),
		);
		luts.push(luts[2]); // index 3: the same colours for the flares whose line fades in late (version 3 Chrysanthemum)
		luts.push(Array.from({ length: STEPS }, () => (bwRamp ? "rgb(255, 255, 255)" : "rgb(226, 233, 246)"))); // index 4: silver white (about a tenth of the Kamuro flares, version 3)
		luts.push(Array.from({ length: STEPS }, (_, i) => (bwRamp ? "rgb(255, 255, 255)" : `rgb(255, ${Math.round(150 + 55 * (i / (STEPS - 1)))}, ${Math.round(40 + 90 * (i / (STEPS - 1)))})`))); // index 5: amber orange, paling a little as it cools (a quarter of the Kamuro flares, version 3)
		luts.push(Array.from({ length: STEPS }, (_, i) => (bwRamp ? 'rgb(255, 255, 255)' : `rgb(255, ${Math.round(60 + 90 * (i / (STEPS - 1)))}, ${Math.round(55 + 80 * (i / (STEPS - 1)))})`))); // index 6: red, for the Peony with strobe
		luts.push(Array.from({ length: STEPS }, (_, i) => (bwRamp ? 'rgb(255, 255, 255)' : `rgb(${Math.round(120 + 70 * (i / (STEPS - 1)))}, ${Math.round(80 + 80 * (i / (STEPS - 1)))}, 255)`))); // index 7: bluish purple, for the strict Peony
		const ramp = (a: number[], b: number[]) =>
			Array.from({ length: STEPS }, (_, i) => {
				if (bwRamp) return 'rgb(255, 255, 255)';
				const q = i / (STEPS - 1);
				return `rgb(${a.map((v, c) => Math.round(v + (b[c] - v) * q)).join(', ')})`;
			});
		luts.push(ramp([70, 255, 120], [150, 255, 195])); // index 8: green
		luts.push(ramp([60, 130, 255], [140, 195, 255])); // index 9: blue
luts.push(ramp([255, 70, 190], [255, 150, 230])); // index 10: magenta
		luts.push(ramp([255, 175, 150], [255, 220, 195])); // index 11: rose gold (only the Brocade of the five-click cascade)
luts.push(ramp([185, 215, 255], [235, 245, 255])); // index 12: ice silver-blue (only the Brocade of the five-click cascade)
		luts.push(ramp([255, 200, 60], [255, 232, 140])); // index 13: golden yellow (the finale, 26 Nov 2026)
		luts.push(ramp([214, 128, 34], [238, 178, 84])); // index 14: orange ochre (the finale)
		luts.push(ramp([255, 244, 165], [255, 250, 212])); // index 15: light yellow (the finale's red bursts have some sparks of it)
		sprites = luts.map((row) => row.map(makeSprite));
		spritesSharp = luts.map((row) => row.map(makeSharp));
	};

	const step = (u: number) => Math.min(STEPS - 1, Math.max(0, Math.round(u * 0.92 * (STEPS - 1))));

	/** Stamp a soft round dot (size is the size of its bright part; the glow reaches a little further). */
const dot = (ctx: CanvasRenderingContext2D, hue: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15, x: number, y: number, u: number, size: number) => {
		const d = size * 2.8;
		ctx.drawImage(sprites[hue][step(u)], x - d / 2, y - d / 2, d, d);
	};

	// ---- building a burst from random traits ----
const makeBurst = (x: number, y: number, unit: number, kind: Kind, tintOverride?: number, scaleK = 1, forceStrict = false): Burst => {
		const sparks: Spark[] = [];
		const add = (o: Partial<Spark>) =>
			sparks.push({ a: Math.random() * TAU, s: 1, ph: Math.random() * TAU, jit: rnd(0.85, 1.15), life: 1, hue: 0, split: false, pop: 0, star: false, delay: 0, dim: 1, k: rnd(0.85, 1.15), pn: 0, pr: 0, pw: 0, wf: TAU * rnd(1.5, 4), head: false, ...o });
		let mode: Mode = 'one';
		let R = rnd(150, 250) * unit;
		let dur = rnd(3.6, 4.8);
		let droop = 0.1;
		let dpow = 2;
		let size = 2.4;
		let trail = 0;
		let tstep = 0.02;
		let blink = false;
		let cs = 1;
		let fp = 2;
		let drag = 1;
		let streak = false;
		let tau = 0.12;
		let headTau = 0.1;
		let wob = 0;
		let wobPow = 0;
		let strobe: StrobeData | undefined;
		let pistil: Burst['pistil'];
		// A Peony is one of two forms, chosen at random (50 / 50) in the show: the organic one (one side reaches further, it drifts
		// to an oval, two colours with a core) and the strict one (an even round ball, one bluish-purple colour, no core).
		// The lab forces a form with the fraction of the version: 2.1 organic, 2.2 strict.
		const peonyForm = ver < 3 && ver % 1 > 0.05 ? (Math.round((ver % 1) * 10) === 1 ? 'organic' : 'strict') : 'random';
const peonyStrict = kind === 'peony' && (forceStrict || peonyForm === 'strict' || (peonyForm === 'random' && Math.random() < 0.5));
		let tint = 0;
		let lift = 0;
		let bend = 0;
		let crinkle = 0;
		let crFreq = 0;
		let bead = 0;
		let shift = false;
		let ember = 0.6;
		let squash = rnd(0.88, 1);
		let skew = rnd(-0.12, 0.12);

		if (kind === 'peonystrobe') {
			tint = choose([[6, 0.38], [8, 0.22], [9, 0.2], [10, 0.12], [5, 0.08]]); // mostly red (the reference), then green, blue, magenta, amber
			// a red Peony with a white strobing pistil (Supreo's reference frame): a quite uniform radial ball (no one-sided reach,
			// no droop), the red dots lying on a sphere seen from the front (so they crowd toward the rim), and in the middle a
			// core of white stars that stay in place and blink
			mode = 'one';
			R = rnd(150, 210) * unit;
			dur = rnd(4.2, 5);
			droop = 0.015;
			size = 3.2;
			const n = Math.round(rnd(125, 150));
			for (let i = 0; i < n; i++) {
				const z = rnd(-1, 1);
				add({ a: Math.random() * TAU, s: Math.max(0.2, Math.sqrt(1 - z * z)), jit: rnd(0.97, 1.03), life: rnd(0.72, 1) });
			}
			pistil = [];
			for (let i = 0; i < 81; i++) {
				let px = 0;
				let py = 0;
				let pz = 0;
				let rho = 2;
				while (rho > 1) {
					px = rnd(-1, 1);
					py = rnd(-1, 1);
					pz = rnd(-1, 1);
					rho = Math.hypot(px, py, pz);
				}
				const born = 0.25 + 0.5 * rho + rnd(0, 0.2);
				pistil.push({ x: px * R * 0.3, y: py * R * 0.3, b: born, d: dur * (0.36 + 0.26 * rho + rnd(0, 0.06)), f: rnd(4, 9), ph: rnd(0, TAU), sz: rnd(1.5, 2.4) });
			}
		} else if (peonyStrict) {
			// the strict Peony, as the definition has it: a round ball of coloured stars with no tails, even in every direction
			// (the stars lie on a sphere seen from the front, so they crowd toward the rim), one colour, no core, and the stars
			// go out within a narrow window at the end
			mode = 'one';
			tint = choose([[7, 0.34], [9, 0.22], [8, 0.2], [10, 0.14], [5, 0.1]]); // mostly bluish purple, then blue, green, magenta, amber
R = rnd(120, 180) * unit;
			dur = rnd(3.2, 4);
			droop = 0.015;
			size = 3.2;
			const n = Math.round(rnd(100, 125));
			for (let i = 0; i < n; i++) {
				const z = rnd(-1, 1);
				add({ a: Math.random() * TAU, s: Math.max(0.2, Math.sqrt(1 - z * z)), jit: rnd(0.97, 1.03), life: rnd(0.85, 1) });
			}
		} else if (kind === 'peony') {
			// a round ball of crisp dots: uneven in reach and in life, no trails, a different-coloured core
			mode = 'two';
			R = rnd(120, 180) * unit;
			dur = rnd(3.2, 4);
			droop = rnd(0.02, 0.08);
			size = 3.2;
			const asym = rnd(0.2, 0.4);
			const dir = Math.random() * TAU;
			const n = Math.round(rnd(90, 119)); // 5 % fewer than before (Supreo found the glow too bright where dense)
			for (let i = 0; i < n; i++) {
				const a = Math.random() * TAU;
				const reach = (rnd(0.55, 1) * (1 + asym * Math.cos(a - dir))) / (1 + asym);
				add({ a, s: Math.min(1, Math.max(0.3, reach)), life: rnd(0.5, 1) });
			}
			for (let i = 0; i < 30; i++) add({ s: rnd(0.2, 0.4), hue: 1, life: rnd(0.5, 0.8) });
		} else if (kind === 'brocade') {
			// very many fine gold sparks: round at first, then a late, thick droop with twinkling tails
			mode = Math.random() < 0.6 ? 'one' : 'shift';
			R = rnd(150, 210) * unit;
			dur = rnd(5.5, 6.5);
			droop = rnd(0.85, 1.05);
			dpow = 1.8;
			size = 1.6;
			trail = 9;
			tstep = 0.03;
			blink = true;
			cs = 0.5;
			fp = 3;
			if (!legacy) {
				// version 2: a weeping arc. The sparks leave at a moderate pace (no fast straight spokes like the Farfalle's) and
				// gravity bends them over early, so the burst is a drooping dome; each spark sets off a moment after the next, so it
				// blooms unevenly; and the flares wiggle more and more as they die out
				drag = 0.85;
				dpow = 1.15;
				droop = rnd(1.3, 1.7);
				lift = 0.5;
				trail = 12;
				wob = 0.06;
				wobPow = 2;
			}
			if (ver >= 3) {
				// version 3, the Brocade Crown (gold thin arcs that rise and fall, each ending in a brighter jewel star): the
				// flares leave fast and brake sooner (as the Chrysanthemum and the Kamuro), the arcs are thinner, there is no
				// wiggle as they die out, the shimmer starts flare by flare, the burst is shorter, and the tails come apart into glitter
				drag = 4.9; // as the Chrysanthemum (4.5), scaled for the longer life so the opening is as fast as before
				R *= 0.9; // the spread once it has blossomed is 10 % smaller (22 Nov 2026)
				dur = rnd(5, 5.8); // 22 Nov: the dying phase is longer (was 4.6 to 5.4), with drag raised to keep the opening as fast
				wob = 0;
				lift = 0.4;
				bend = 0.09;
				trail = 18; // long glittering tails (the Brocade is known for them), fading slowly after the cliff
				tstep = 0.03;
			}
			const n = Math.round(rnd(143, 190) * (ver >= 3 ? 0.85 : 1)); // 5 % fewer than before; version 3: 15 % fewer again
for (let i = 0; i < n; i++) add({ s: ver >= 3 ? (Math.random() < 0.2 ? rnd(0.4, 0.6) : Math.random() < 0.06 ? rnd(1, 1.1) : rnd(0.6, 1)) : rnd(0.6, 1), ...(ver >= 3 ? { k: rnd(0.55, 1.6) } : {}), life: ver >= 3 ? rnd(0.88, 1) : rnd(0.75, 1), split: Math.random() < 0.1, delay: legacy ? 0 : rnd(0, 0.07) });
		} else if (kind === 'kamuro') {
			// a few thick saffron streaks that fall at once and end in small crackles
			mode = 'one';
			R = rnd(140, 200) * unit;
			dur = 7;
			droop = rnd(1, 1.3);
			dpow = 1.3;
			size = legacy ? 3.6 : 2.2; // version 2 is thinner
			trail = 16;
			tstep = 0.014;
			cs = 0.55;
			fp = 3;
			drag = legacy ? 1 : ver >= 3 ? 4 : 1.75; // version 2: the streaks branch out fast, then slow gradually; version 3: much faster, braking sooner (as the Chrysanthemum)
			if (ver >= 3) dur = 5.5; // and the whole burst is shorter (it was 7 s)
			squash = 0.9;
			const n = Math.round(rnd(28, 38) * (ver >= 3 ? KAMURO_DENSITY * (1 + (ver - 3) % 1) : 1)); // version 3: 5 % more flares; the lab shows 3.1, 3.2, 3.3 for 10, 20, 30 % more still (density steps for review)
			for (let i = 0; i < n; i++) {
				const pops = Math.random() < 0.6;
				// version 2: each secondary crackle is different (4 to 11 tiny flares, spread wide or narrow, over a shorter or
				// longer time); version 1: always 7 flares in the same ring
				add({
					s: ver >= 3 ? (Math.random() < 0.2 ? rnd(0.35, 0.55) : Math.random() < 0.06 ? rnd(1, 1.1) : rnd(0.55, 1)) : rnd(0.55, 1), // version 3: a fifth fall short, a few overshoot
					delay: ver >= 3 ? rnd(0, 0.02) : 0, // version 3: the streaks do not all leave at the same instant
					life: rnd(0.85, 1),
					pop: pops ? (ver >= 3 ? rnd(0.4, 0.75) : rnd(0.45, 0.85)) : 0,
					pn: legacy ? 7 : Math.round(rnd(4, 11) * (ver >= 3 ? 0.9 : 1)), // version 3: 10 % fewer flares in each crackle
					pr: legacy ? 0.085 : rnd(0.05, 0.13) * (ver >= 3 ? 0.85 : 1), // version 3: the crackles spread 15 % less
					pw: legacy ? 0.08 : rnd(0.07, 0.15),
				});
			}
		} else if (kind === 'farfalle') {
			// two layers: a bold, symmetric outer shell, and a quieter inner set that opens a beat later, with glitter
			mode = 'one';
			R = rnd(170, 240) * unit;
			dur = 6.5;
			droop = 0.06;
			size = 4.2;
			trail = 12;
			tstep = 0.02;
			fp = 3;
			cs = 0.7;
			squash = 1;
			skew = 0;
			if (!legacy) {
				// version 2: the flares leave very fast, are thin, the heads dim quickly, and the path stays as a faint, gently
				// wiggling streak that comes apart into embers which go out one by one and fall
				streak = true;
				drag = 2;
				size = 2.2;
				trail = 14;
				tstep = 0.012;
				headTau = 0.11;
				tau = 0.14;
				wob = 0.03;
				ember = 0.6;
			}
			const n = Math.round(rnd(60, 72));
			for (let i = 0; i < n; i++) add({ a: (TAU * i) / n + rnd(-0.03, 0.03), s: rnd(0.95, 1), life: streak ? 1 : rnd(0.85, 1) });
			for (let i = 0; i < 36; i++) add({ s: rnd(0.38, 0.5), hue: 1, delay: 0.12, dim: 0.7, life: streak ? 1 : rnd(0.85, 1) });
			for (let i = 0; i < 40; i++) add({ s: rnd(0.12, 0.5), hue: 1, delay: 0.12, star: true });
		} else if (kind === 'strobe') {
			// a ring of equal dots, then a big silver ball of twinkling stars. A real ball seen from the outside is dense in
			// the middle and thin at the rim, so the stars are scattered through a sphere and drawn flat. They appear from the
			// middle outward, and die out from the outside in, with a few stragglers still blinking here and there.
			R = Math.min(w, h) * (ver >= 3 ? rnd(0.15, 0.29) : rnd(0.36, 0.46)); // version 3: smaller again (22 Nov, 0.21 to 0.39 became 0.15 to 0.29 of the shorter side), and each burst is its own
			dur = ver >= 3 ? rnd(8.2, 10.4) : 9.5;
			// version 3: no two Strobes alike: each draws its own star size, blink rate, share of gold, density, slight oval and lean
			const vr = ver >= 3 ? { sz: rnd(0.75, 1.3), f: rnd(0.8, 1.4), gold: rnd(0.1, 0.4), sq: rnd(0.85, 1.15), sk: rnd(-0.15, 0.15), den: rnd(0.85, 1.15) } : { sz: 1, f: 1, gold: 0.25, sq: 1, sk: 0, den: 1 };
			const ball: StrobeData['stars'] = [];
			const starCount = legacy ? 640 : ver >= 3 ? Math.max(130, Math.round(576 * vr.den * Math.pow(R / (Math.min(w, h) * 0.46), 2))) : 576; // version 3: the same density at every size
			for (let i = 0; i < starCount; i++) {
				let px = 0;
				let py = 0;
				let pz = 0;
				let rho = 2;
				while (rho > 1) {
					px = rnd(-1, 1);
					py = rnd(-1, 1);
					pz = rnd(-1, 1);
					rho = Math.hypot(px, py, pz);
				}
				const born = 0.5 + 1.7 * rho + rnd(0, 0.35);
				const straggler = Math.random() < 0.12;
				const died = straggler ? rnd(dur * 0.84, dur * 0.97) : dur * 0.92 - 4.4 * rho + rnd(-0.3, 0.3);
				ball.push({ x: px * R + py * R * vr.sk, y: py * R * vr.sq, b: born, d: Math.max(born + 1.5, died), f: rnd(0.7, 2) * vr.f, ph: rnd(0, TAU), sz: rnd(1.1, 2.3) * vr.sz, gold: !legacy && Math.random() < vr.gold });
			}
			strobe = {
				ring: 72,
				stars: ball,
				smoke: Array.from({ length: ver >= 3 ? 13 : 5 }, () => ({ dx: rnd(-1, 1), dy: rnd(-1, 1), k: rnd(0.55, 1), ph: rnd(0, TAU), sp: rnd(6, 16), tau: rnd(0.2, 0.42), fr: rnd(8, 15), ox: rnd(-1, 1), oy: rnd(-1, 1) })),
			};
		} else {
			// the Chrysanthemum: brilliant flares with long trails that curl down, and glittering stars between them
			mode = 'two';
			R = Math.min(w, h) * rnd(0.42, 0.52);
			dur = 9;
			droop = rnd(0.28, 0.4);
			dpow = 2.4;
			size = 3;
			trail = 18;
			tstep = 0.016;
			fp = 3;
			cs = 0.8;
			if (!legacy) {
				// version 2 (see the Farfalle)
				streak = true;
				drag = 2;
				size = 1.9;
				trail = 16;
				tstep = 0.012;
				headTau = 0.09;
				tau = 0.16;
				wob = 0.03;
				ember = 0.7;
			}
			if (ver >= 3) {
				// version 3, from Supreo's three reference frames: a fine crinkle in the trails that grows with their age, round
				// glowing heads that keep falling, trails that break into beads late, and a colour that moves on over the life
				cs = 1;
				drag = 4.5; // the flares leave much faster and brake sooner (version 2 had 2), so the spew is over in a moment
				dur = 6.5; // and the whole thing is shorter (it was 9 s)
				trail = 10; // short comets: only the last tenth of the path is a line, the older path is sparse falling dots
				tstep = 0.016;
				tau = 0.09;
				wob = 0; // no sway: a falling spark follows a clean arc
				ember = 0.8;
				crinkle = CRINKLE.size;
				crFreq = 150 * CRINKLE.fineness;
				bead = CRINKLE.beadFrom;
				shift = true;
			}
			const n = Math.round(rnd(133, 171)); // 5 % fewer than before
			for (let i = 0; i < n; i++) add({ s: ver >= 3 ? (Math.random() < 0.2 ? rnd(0.45, 0.7) : Math.random() < 0.06 ? rnd(1, 1.12) : rnd(0.78, 1)) : rnd(0.78, 1), life: streak ? 1 : rnd(0.85, 1) }); // version 3: a fifth of the rays fall short, a few overshoot
			for (let i = 0; i < 80; i++) add({ s: rnd(0.15, 0.95), life: 1, hue: 1, star: true });
			if (ver >= 3) for (let i = 0; i < 46; i++) add({ s: rnd(0.3, 0.95), life: 1, head: true });
		}
		// with two colours, some outer flares take the second colour
		if (kind === 'chrysanthemum') sparks.forEach((sp) => (sp.hue = !sp.star && sp.s > 0.45 && Math.random() < 0.3 ? 1 : sp.hue));
		if (kind === 'peony' && !peonyStrict) sparks.forEach((sp) => (sp.hue = sp.s > 0.45 && Math.random() < 0.35 ? 1 : sp.hue));

if (tintOverride !== undefined) tint = tintOverride;
		R *= scaleK; // (the reach of every spark is worked out from R when it is drawn, so scaling it here scales the whole burst)
		return { x, y, age: 0, dur, R, kind, sparks, droop, dpow, squash, skew, mode, size, trail, tstep, blink, cs, fp, drag, streak, tau, headTau, wob, wobPow, lift, ember, crinkle, crFreq, bead, shift, bend, tint, strobe, pistil, gx, gy, t0: 0 };
	};

	/** Open a burst, and let its sound be heard a little later. */
const open = (f: Frame, x: number, y: number, kind: Kind, near = false, tintOverride?: number, loudK = 1, scaleK = 1, forceStrict = false, smoke = false) => {
		const unit = Math.min(w, h) / 800;
		[gx, gy] = windAt(f.t);
const b = makeBurst(x, y, unit, kind, tintOverride, scaleK, forceStrict);
		b.t0 = f.t;
		bursts.push(b);
if (bursts.length > 72) bursts.splice(0, bursts.length - 72); // (the five-click cascade holds 60 at once)
		if (smoke) spawnSmoke(b.x, b.y, b.R);
		f.fx({
kind: kind === 'chrysanthemum' ? 'grand' : kind === 'peonystrobe' ? 'peony' : kind,
			pan: Math.max(-1, Math.min(1, (x / w - 0.5) * 1.6)),
			// the sound follows this burst's real size (22 Nov 2026): its reach against a typical one of its kind sets how loud
			// the bang is (bigger: louder) and, a little, how deep and long it is
			size: Math.min(1, Math.max(0.05, SIZE[kind] * Math.pow(Math.max(0.3, Math.min(1.8, b.R / Math.min(w, h) / NOMINAL[kind])), 0.8))),
loud: loudK * Math.min(1.45, Math.max(0.55, Math.pow(Math.max(0.3, Math.min(1.8, b.R / Math.min(w, h) / NOMINAL[kind])), 1.4))),
			delay: near ? rnd(0.06, 0.14) : kind === 'chrysanthemum' ? rnd(0.15, 0.3) : rnd(0.08, 0.18),
			pops:
				kind === 'kamuro'
					? b.sparks.filter((s) => s.pop).map((s) => s.pop * b.dur)
					: b.strobe
						? // a tiny tick as every third star appears and every fifth goes out
							strobeTicks(b.strobe)
						: undefined,
			second: kind === 'farfalle' ? 0.12 * b.dur : undefined,
		});
	};

	// ---- the five-click cascade (26 Nov 2026) ----
	// Five quick clicks (within 2.5 s, then a rest of 20 s) set off a grand finale of 30 bursts within 1.5 seconds that fills almost the
	// whole screen: 60 % Peony and 40 % Brocade (Supreo's mix). It does not matter where the clicks are: the bursts are laid on a
	// grid over the window and fire from the centre of the display outward, to both sides, so the finale builds up from the middle.
	// The Brocade of the cascade takes colours it does not take in the ordinary show (rose gold, ice, violet, green, blue,
	// magenta); the ordinary Brocade stays gold. The shells have a short, even lead (about 0.7 s) so the cascade starts almost at
	// once and keeps its order, and each bang is a little quieter so that twenty together stay below the grand Chrysanthemum.
const CASCADE_COLS = 8;
const CASCADE_ROWS = 5;
const CASCADE_COUNT = 34; // along the arch (26 Dec 2026: 34 and 16 in the core, 50 in all; it was 40 and 20)
const CASCADE_SPAN = 2.5; // seconds, from the first burst launched to the last (1.5 until 26 Nov 2026: a longer build-up shows the sweep from the centre)
	const CASCADE_PEONY_SHARE = 1; // the share of Peony in the cascade: 1 is all Peony (an experiment, 26 Nov 2026); Supreo's first mix was 0.6 (the rest Brocade)
	const CASCADE_FINALE = false; // true: a grand Chrysanthemum closes the cascade (it replaced the single Chrysanthemum on five clicks)
	const CASCADE_BROCADE = [11, 12, 7, 8, 9, 10];
	const shuffle = <T,>(a: T[]): T[] => {
		for (let i = a.length - 1; i > 0; i--) {
			const j = Math.floor(Math.random() * (i + 1));
			[a[i], a[j]] = [a[j], a[i]];
		}
		return a;
	};
	// The arc (26 Nov 2026, Supreo): the finale as a giant arch across the screen. 30 strict Peony in two rows along an arch: the
	// middle ones highest and biggest, the ones at the sides lower and smaller. Colours go by height: the higher half purple (50 % of
	// all), the lower half blue (30 %) and red (20 %), mixed. It still fires from the centre outward in 1.5 s. CASCADE_ARC = false
	// goes back to the grid of the mixed cascade.
const CASCADE_ARC = true;
const CASCADE_CORE = 16; // extra bursts, all in the middle third, on top of the CASCADE_COUNT along the arc
// true: the bursts open in a random order all over the arch (Supreo, 26 Dec 2026, on trial). false: from the centre out, the core first.
const CASCADE_SCATTER = true;
const CASCADE_MIDDLE_BOOST = 1.15; // every burst in the middle third of the screen is this much bigger (Supreo, 26 Nov 2026: +15 %)
	const CASCADE_CORE_AT = 0; // where in the 1.5 s window the core starts, as a share of it (0 = with the middle of the arc)
	/** n launch times over the span, unevenly: little volleys of one to five, close together, with a longer pause between. */
	const rhythm = (n: number) => {
		const at: number[] = [];
		let t = 0;
		while (at.length < n) {
			for (let left = 1 + Math.floor(Math.random() * 5); left > 0 && at.length < n; left--) {
				at.push(t);
				t += rnd(0, 0.04);
			}
			t += rnd(0.1, 0.4);
		}
		const last = at[n - 1] || 1;
		return at.map((v) => (v / last) * CASCADE_SPAN);
	};
	const cascadeArc = (f: Frame) => {
		const cols = CASCADE_COUNT / 2;
const cells: { x: number; y: number; u: number; d: number }[] = [];
		// Every finale draws its own arch (Supreo, 26 Nov 2026: it was too symmetrical): the top of the arch is off the middle by a
		// random amount, one end is lower than the other, each side falls at its own steepness and reaches its own distance, the
		// columns are unevenly spaced, and every burst is a little off its place and a little different in size.
		const peakU = rnd(-0.25, 0.25); // where the top of the arch is (0 is the middle of the window; -1 the left end, 1 the right)
		const tilt = rnd(-0.1, 0.1); // positive: the right end is lower
		const kL = rnd(0.1, 0.28); // how steeply the left and the right sides fall away
		const kR = rnd(0.1, 0.28);
		const reachL = rnd(0.35, 0.46); // how far each side reaches (a share of the width from the middle)
		const reachR = rnd(0.35, 0.46);
		const top = rnd(0.25, 0.34); // the height of the top of the arch
		if (!guardOn) console.log("finale arch", { peakU: +peakU.toFixed(2), tilt: +tilt.toFixed(3), kL: +kL.toFixed(2), kR: +kR.toFixed(2), reachL: +reachL.toFixed(2), reachR: +reachR.toFixed(2), top: +top.toFixed(2), rightEnd: tilt > 0 ? "lower" : "higher" }); // (with ?noguard in the address: what shape this finale drew)
		for (let k = 0; k < cols; k++) {
			const u = (k - (cols - 1) / 2) / (cols / 2) + rnd(-0.3, 0.3) / cols; // -1 (left) to 1 (right), unevenly spaced
			const du = u - peakU;
			const base = top + (du < 0 ? kL : kR) * du * du + tilt * u; // the arch: highest at its top, lower at the sides
			const along = rnd(-0.02, 0.02);
			for (const dy of [-0.04, 0.1]) {
				cells.push({
					x: Math.min(0.95, Math.max(0.05, 0.5 + (u < 0 ? reachL : reachR) * u + rnd(-0.025, 0.025))),
					y: Math.min(0.62, Math.max(0.1, base + dy + along + rnd(-0.03, 0.03))),
					u,
					d: Math.min(1, Math.abs(du)),
				});
			}
		}
		// colours by height
const nGold = Math.round(cells.length * 0.45);
		const nOchre = Math.round(cells.length * 0.35);
		const tints: number[] = [];
		// (the height is nudged a little at random so the bands have ragged edges)
		cells
			.map((c, i) => ({ i, k: c.y + rnd(-0.03, 0.03) }))
			.sort((p, q) => p.k - q.k)
			.forEach((o, j) => (tints[o.i] = j < nGold ? 13 : j < nGold + nOchre ? 14 : 16)); // golden yellow, orange ochre, then the red-and-yellow ones
		// when each one goes up: the arch from the centre outward and the core early, or, scattered, all of them shuffled together
		const times = rhythm(cells.length + CASCADE_CORE);
		const slots = CASCADE_SCATTER ? shuffle([...times]) : [];
		// from the centre outward
		const order = cells.map((_, i) => i).sort((p, q) => Math.abs(cells[p].u) - Math.abs(cells[q].u) + rnd(-0.04, 0.04));
		order.forEach((i, rank) => {
			const c = cells[i];
			queue.push({
				at: f.t + (CASCADE_SCATTER ? slots[rank] : times[Math.round((rank / (cells.length - 1)) * (times.length - 1))]),
				kind: 'peony',
				x: w * c.x,
				y: h * c.y,
				lead: 0.7 + rnd(-0.05, 0.05),
				tint: tints[i],
strict: true,
				smoke: true,
				loud: 0.4,
scale: (1.3 - 0.65 * c.d) * rnd(0.88, 1.12) * (Math.abs(c.x - 0.5) < 1 / 6 ? CASCADE_MIDDLE_BOOST : 1), // (biggest at the top of the arch, whatever its place) // 1.3 times a normal burst in the middle, about 0.7 at the ends, and 15 % more inside the middle third
			});
		});
		// the bright core (Supreo, 26 Nov 2026): CASCADE_CORE more bursts, all in the middle third of the screen (and not spread along the
		// arc), so that where they overlap they may read as one bright light. The same colour split (50 / 30 / 20), big, a little
		// quieter each, and launched with the middle of the arc (the first part of the window; CASCADE_CORE_AT moves them later).
		const nCore = CASCADE_CORE;
		const coreTints = shuffle(Array.from({ length: nCore }, (_, i) => (i < Math.round(nCore * 0.45) ? 13 : i < Math.round(nCore * 0.8) ? 14 : 16)));
		for (let i = 0; i < nCore; i++) {
			queue.push({
				at: f.t + (CASCADE_SCATTER ? slots[cells.length + i] : (CASCADE_CORE_AT + (i / Math.max(1, nCore - 1)) * 0.25) * CASCADE_SPAN),
				kind: 'peony',
x: w * (0.5 + peakU * 0.15 + rnd(-0.13, 0.13)), // (the core leans a little toward the top of the arch)
y: h * (top + rnd(-0.03, 0.12)),
				lead: 0.7 + rnd(-0.05, 0.05),
				tint: coreTints[i],
				strict: true,
loud: 0.25,
				core: true,
				smoke: true,
scale: (1.1 + rnd(0, 0.3)) * CASCADE_MIDDLE_BOOST,
			});
		}
	};
	const cascade = (f: Frame) => {
		if (CASCADE_ARC) {
			cascadeArc(f);
			return;
		}
		const nPeony = Math.round(CASCADE_COUNT * CASCADE_PEONY_SHARE);
		const kinds = shuffle(Array.from({ length: CASCADE_COUNT }, (_, i): Kind => (i < nPeony ? 'peony' : 'brocade')));
		// a grid of cells over the window, each burst a little off its cell's middle; ordered by distance from the centre of the display
		const cells: { x: number; y: number; d: number }[] = [];
		for (let c = 0; c < CASCADE_COLS; c++) {
			for (let r = 0; r < CASCADE_ROWS; r++) {
				const x = 0.09 + (0.82 * (c + 0.5)) / CASCADE_COLS + rnd(-0.03, 0.03);
				const y = 0.13 + (0.5 * (r + 0.5)) / CASCADE_ROWS + rnd(-0.03, 0.03);
				cells.push({ x, y, d: Math.hypot((x - 0.5) * 1.3, y - 0.38) });
			}
		}
		cells.sort((p, q) => p.d - q.d);
		cells.forEach((cell, i) => {
			const kind = kinds[i];
			queue.push({
				at: f.t + (i / (CASCADE_COUNT - 1)) * CASCADE_SPAN,
				kind,
				x: w * cell.x,
				y: h * cell.y,
				lead: 0.7 + rnd(-0.05, 0.05),
				tint: kind === 'brocade' ? CASCADE_BROCADE[Math.floor(Math.random() * CASCADE_BROCADE.length)] : undefined,
loud: 0.4,
				// the middle ones are the biggest (about 1.45 times a normal burst), the ones at the corners the smallest (about 0.7 times)
				scale: Math.max(0.7, Math.min(1.45, 1.45 - 1.5 * cell.d)),
			});
		});
		if (CASCADE_FINALE) queue.push({ at: f.t + CASCADE_SPAN + 0.6, kind: 'chrysanthemum', x: w * 0.5, y: h * 0.4, lead: 1 });
	};

	// ---- the show: what happens, and when ----
	const place = () => {
		let x = rnd(0.15, 0.85);
		for (let i = 0; i < 5 && Math.abs(x - lastX) < 0.2; i++) x = rnd(0.15, 0.85);
		lastX = x;
		return { x: x * w, y: h * rnd(0.2, 0.5) };
	};

	const planNext = (t: number) => {
		// the lab page (a temporary preview): only one kind, at an even rhythm, with nothing else going on
		if (opts.only) {
			const g = opts.gap ?? [5, 7];
			nextAt = t + rnd(g[0], g[1]);
			const p = place();
			const grand = opts.only === 'chrysanthemum' || opts.only === 'strobe';
			queue.push({ at: t, kind: opts.only, x: grand ? w * rnd(0.35, 0.65) : p.x, y: grand ? h * 0.42 : opts.only === 'kamuro' ? Math.min(p.y, h * 0.38) : p.y });
			return;
		}
		// the gap to the next event is random and skewed toward the short side (3 to 11 s), and an event is one shell (66 %), a close
		// pair (26 %) or, rarely, a close trio (8 %); the shells that come along add a little to the gap
		const roll = Math.random();
		const count = roll < 0.66 ? 1 : roll < 0.92 ? 2 : 3;
		nextAt = t + 3 + 8 * Math.pow(Math.random(), 1.3) + (count - 1) * 1.6;
		// about half of the gaps hold a swish, like a rocket rising to the sky: sound only, somewhere in the middle of the gap
		if (swishAt === 0 && Math.random() < 0.5) swishAt = t + (nextAt - t) * rnd(0.35, 0.8);
		// about two gaps in five (and always if none for 40 s, so the first one comes soon), a ladi is due a few seconds
		// later; it goes off at the first quiet moment
		if (ladiAt === 0 && (t - lastLadi > 40 || Math.random() < 0.4)) ladiAt = t + rnd(3.5, 5.5);
		// about every 40 s, the grand one (the first from about 10 s)
if (t > 10 && t - lastGrand > 30 && Math.random() < 0.5) {
			lastGrand = t;
			queue.push({ at: t, kind: 'chrysanthemum', x: w * rnd(0.3, 0.7), y: h * 0.42 });
			return;
		}
const main = pick<Kind>({ peonystrobe: 0.14, peony: 0.32, brocade: 0.2, kamuro: 0.26, farfalle: 0, strobe: 0.22, chrysanthemum: 0 }, lastMain);
		lastMain = main;
		const p = place();
		queue.push({ at: t, kind: main, x: main === 'strobe' ? w * rnd(0.3, 0.7) : p.x, y: main === 'kamuro' ? Math.min(p.y, h * 0.38) : main === 'strobe' ? h * rnd(0.35, 0.45) : p.y });
		const near = (kind: Kind, delay: number) =>
			queue.push({ at: t + delay, kind, x: Math.min(w * 0.9, Math.max(w * 0.1, p.x + w * rnd(-0.2, 0.2))), y: Math.min(h * 0.55, Math.max(h * 0.18, p.y + h * rnd(-0.1, 0.1))) });
		// the shells that come along (count - 1 of them): close to the first one, each a moment after the last, of other kinds;
		// a Brocade likes to come with a Peony (and sometimes the other way round)
		let prev: Kind = main;
		let lag = 0;
		for (let i = 1; i < count; i++) {
			lag += rnd(0.6, 1.8);
			let kind = pick<Kind>({ peonystrobe: 0.14, peony: 0.32, brocade: 0.2, kamuro: 0.26, farfalle: 0, strobe: 0.22, chrysanthemum: 0 }, prev);
			if (i === 1 && main === 'peony' && Math.random() < 0.5) kind = 'brocade';
			else if (i === 1 && main === 'brocade' && Math.random() < 0.4) kind = 'peony';
			near(kind, lag);
			prev = kind;
		}
	};

	// ---- drawing ----
const where = (b: Burst, sp: Spark, su: number, dx0: number, dy0: number, seg = 0): [number, number] => {
		const e = ease(su, sp.k * b.drag);
		const r = b.R * e * sp.s * sp.jit * (sp.star ? 0.85 : 1);
		let x = Math.cos(sp.a) * r;
		let y = Math.sin(sp.a) * r * b.squash;
		x += y * b.skew;
		// a gentle wiggle across the path that grows as the streak grows longer (each spark has its own rhythm)
		if (b.wob) {
			const wv = b.wob * r * (b.wobPow ? Math.pow(Math.max(0, su), b.wobPow) : 1) * Math.sin(sp.ph + su * sp.wf) * (b.shift ? 1 - Math.min(1, Math.max(0, (su - 0.25) / 0.4)) : 1); // version 3 Chrysanthemum: the sway dies away, so the late trails fall straight
			x -= Math.sin(sp.a) * wv;
			y += Math.cos(sp.a) * wv;
		}
		// the crinkle (version 3 Chrysanthemum): a fine, uneven sideways jitter in the line. It is fixed along the path (so the
		// line keeps its shape while the head moves on), stronger the older that part of the line is, and stronger later in the life
		if (b.crinkle) {
			const w = Math.min(1, Math.max(0, su) * 1.3) * 0.8; // early it is across the spoke, later across the falling line
			const amp = Math.min(1.2, b.crinkle * b.R * 0.0035 * Math.min(1, seg / 0.045) * (0.35 + 0.65 * Math.min(1, b.age / b.dur / 0.5))); // a bounded shimmer, never more than 1.2 px off the line
			const cv = amp * Math.sin(sp.ph * 3 + su * b.crFreq) * (0.6 + 0.4 * Math.sin(sp.ph + su * b.crFreq * 0.37));
			x += cv * (-Math.sin(sp.a) * (1 - w) + w);
			y += cv * Math.cos(sp.a) * (1 - w);
		}
		// a gentle sideways bend that develops as the streak brakes (each streak its own side and amount)
		if (b.bend) {
			const bv = b.bend * (hash(sp.ph, 91) * 2 - 1) * r * (1 - Math.exp(-Math.max(0, su) * 6));
			x -= Math.sin(sp.a) * bv;
			y += Math.cos(sp.a) * bv;
		}
		// a willow arc: the spark first rises (up to `lift` of the reach), then gravity brings it over and down
		if (b.lift) y -= b.lift * b.R * sp.s * Math.sin(Math.PI * Math.min(1, Math.max(0, su) / 0.6));
		y += b.droop * b.R * Math.pow(su, b.dpow) * (0.6 + 0.4 * sp.s);
		if (b.shift) y += b.R * 0.45 * Math.pow(Math.max(0, su - 0.3), 2); // and gravity takes over later, straight down
		return [b.x + x + dx0, b.y + y + dy0];
	};

	/** The Strobe: a quick ring of equal dots that dim, then a big silver ball of twinkling stars (see makeBurst). */
	const drawStrobe = (ctx: CanvasRenderingContext2D, b: Burst) => {
		const sb = b.strobe!;
		silver ??= makeSprite(bwRamp ? 'rgb(255, 255, 255)' : 'rgb(226, 233, 246)');
		goldStar ??= makeSprite(bwRamp ? 'rgb(255, 255, 255)' : 'rgb(255, 201, 71)'); // (white with colour off)
		const s = b.age;
		const dx0 = gx - b.gx;
		const dy0 = gy - b.gy;
		const put = (x: number, y: number, size: number, alpha: number, gold = false) => {
			ctx.globalAlpha = Math.min(1, alpha);
			const d = size * 2.8;
			ctx.drawImage(gold ? goldStar! : silver!, x - d / 2, y - d / 2, d, d);
		};
		if (ver >= 3) {
			// 1. (version 3) an organic flash: nine soft patches of silver light, each its own size, place, speed of swelling and
			// life; each drifts a little outward, and each flickers as it dies (smoke scattering light), so the edge is lumpy
			// and moves instead of one round disc that grows evenly and fades with a smooth curve
			const rr = b.R * 0.62;
			if (s < 2) {
				for (const sm of sb.smoke) {
					const swell = 1 - Math.exp(-s * sm.sp);
					const drift = 1 - Math.exp(-s * 2.2);
					const cx = b.x + dx0 + sm.dx * rr * 0.6 * swell + sm.ox * rr * 0.16 * drift;
					const cy = b.y + dy0 + sm.dy * rr * 0.6 * swell + sm.oy * rr * 0.16 * drift;
					const rad = rr * (0.22 + 0.4 * sm.k) * swell + 1;
					const flick = 0.72 + 0.28 * Math.sin(sm.ph + s * sm.fr) * Math.min(1, s / 0.12);
					const al = 0.17 * Math.exp(-s / sm.tau) * flick;
					if (al < 0.004) continue;
					const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
					g.addColorStop(0, `rgba(226, 233, 246, ${al})`);
					g.addColorStop(0.5, `rgba(226, 233, 246, ${al * 0.55})`);
					g.addColorStop(1, 'rgba(226, 233, 246, 0)');
					ctx.globalAlpha = 1;
					ctx.fillStyle = g;
					ctx.beginPath();
					ctx.arc(cx, cy, rad, 0, TAU);
					ctx.fill();
				}
			}
		} else if (!legacy) {
			// 1. (version 2) a flash: a ring of equal dots that appears at once, in place (nothing grows outward), with a soft
			// fill of silver light like light through smoke that swells quickly to fill the ring and goes out with it
			const rr = b.R * 0.62;
			if (s < 1.6) {
				const a = Math.exp(-s / 0.34);
				const swell = 1 - Math.exp(-s * 12);
				for (const sm of sb.smoke) {
					const cx = b.x + dx0 + sm.dx * rr * 0.12 * swell;
					const cy = b.y + dy0 + sm.dy * rr * 0.12 * swell;
					const rad = rr * (0.7 + 0.3 * sm.k) * swell + 1;
					const al = 0.16 * a * (0.8 + 0.2 * Math.sin(sm.ph + s * 8));
					const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
					g.addColorStop(0, `rgba(226, 233, 246, ${al})`);
					g.addColorStop(0.55, `rgba(226, 233, 246, ${al * 0.5})`);
					g.addColorStop(1, 'rgba(226, 233, 246, 0)');
					ctx.globalAlpha = 1;
					ctx.fillStyle = g;
					ctx.beginPath();
					ctx.arc(cx, cy, rad, 0, TAU);
					ctx.fill();
				}
			}
		}
		// 1. (version 1) the ring: equal dots thrown out to a big circle in a moment, dimming quickly
		if (legacy && s < 1.3) {
			const e = (1 - Math.exp(-s * 7)) / (1 - Math.exp(-7));
			const a = Math.exp(-s / 0.28);
			for (let i = 0; i < sb.ring; i++) {
				const ang = (TAU * i) / sb.ring;
				put(b.x + Math.cos(ang) * b.R * e + dx0, b.y + Math.sin(ang) * b.R * e + dy0, 2.6, a);
			}
		}
		// 2. the ball: each star fades in, blinks slowly (no faster than 2 a second, softly), and fades out
		const grow = 1 + 0.05 * (s / b.dur);
		const sag = b.R * 0.025 * (s / b.dur) * (s / b.dur);
		for (const st of sb.stars) {
			if (s < st.b || s > st.d + 0.5) continue;
			const env = Math.min(1, (s - st.b) / 0.35) * Math.min(1, (st.d + 0.5 - s) / 0.5);
			const tw = 0.5 + 0.5 * Math.sin(TAU * st.f * s + st.ph);
			put(b.x + st.x * grow + dx0, b.y + st.y * grow + dy0 + sag, st.sz * (0.75 + 0.5 * tw), env * (0.12 + 0.88 * tw * tw), st.gold);
		}
	};

	const drawBurst = (ctx: CanvasRenderingContext2D, b: Burst, t: number) => {
		if (b.strobe) {
			drawStrobe(ctx, b);
			return;
		}
		const grand = b.kind === 'chrysanthemum';
		const u = b.age / b.dur;
		const peak = grand ? 0.8 : 0.9;
		const dx0 = gx - b.gx;
		const dy0 = gy - b.gy;
		const N = b.trail;
		const trailPaths: Path2D[][] = [[], [], [], [], [], [], [], [], [], [], [], [], [], [], [], []];
		const trailUsed: boolean[][] = [[], [], [], [], [], [], [], [], [], [], [], [], [], [], [], []];
		// the Brocade (version 3): a very light, small smoke underlay at the break, drawn beneath the streaks. A handful of soft
		// patches of different sizes and places (so it is not a round disc), swelling in a moment, drifting up a little, and gone
		// in about a second and a half. Much smaller and fainter than the Strobe's flash.
		// The smoke and the haze are light and farther off, so they answer the wind late: they follow the wind as it was 0.9 s ago.
		const [lagX, lagY] = windAt(Math.max(b.t0, t - 0.9));
		const sdx = lagX - b.gx;
		const sdy = lagY - b.gy;
		if (ver >= 3 && b.kind === 'brocade' && b.age < 2.4) {
			const t = b.age;
			const grey = bwRamp ? '225, 225, 230' : '226, 196, 140';
			for (let i = 0; i < 6; i++) {
				const ang = hash(b.x, i * 3 + 1) * TAU;
				const dist = b.R * (0.04 + 0.14 * hash(b.x, i * 3 + 2));
				const swell = 1 - Math.exp(-t / (0.12 + 0.1 * hash(b.x, i * 3 + 3)));
				const rad = b.R * (0.1 + 0.12 * hash(b.x, i * 3 + 4)) * swell + 1;
const cx = b.x + sdx + Math.cos(ang) * dist * swell;
const cy = b.y + sdy + Math.sin(ang) * dist * swell - b.R * 0.03 * t;
				const al = 0.2 * Math.exp(-t / (0.5 + 0.3 * hash(b.x, i * 3 + 5))) * (0.8 + 0.2 * Math.sin(t * 7 + i * 2));
				if (al < 0.003) continue;
				const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
				g.addColorStop(0, `rgba(${grey}, ${al})`);
				g.addColorStop(0.55, `rgba(${grey}, ${al * 0.5})`);
				g.addColorStop(1, `rgba(${grey}, 0)`);
				ctx.globalAlpha = 1;
				ctx.fillStyle = g;
				ctx.beginPath();
				ctx.arc(cx, cy, rad, 0, TAU);
				ctx.fill();
			}
		}
		// version 3 Chrysanthemum: how far the line has given way to beads (0 to 1), and a warm haze behind the whole burst
		const beadK = b.bead ? Math.min(1, Math.max(0, (u - b.bead) / 0.2)) : 0;
		if (b.shift) {
			const hz = Math.pow(Math.max(0, 1 - u), 1.6) * Math.min(1, 0.25 + u / 0.05) * 0.2;
			const [hr, hg, hb] = bwRamp ? [235, 235, 240] : rampAt(Math.min(1, 0.55 + u * 0.45));
const hx = b.x + sdx;
const hy = b.y + sdy + b.R * b.droop * 0.5 * u * u;
			const hg2 = ctx.createRadialGradient(hx, hy, 0, hx, hy, b.R * 0.62);
			hg2.addColorStop(0, `rgba(${hr}, ${hg}, ${hb}, ${hz})`);
			hg2.addColorStop(1, `rgba(${hr}, ${hg}, ${hb}, 0)`);
			ctx.globalAlpha = 1;
			ctx.fillStyle = hg2;
			ctx.fillRect(hx - b.R, hy - b.R, b.R * 2, b.R * 2);
		}
for (let hue = 0; hue < 16; hue++) {
			for (let k = 0; k < N; k++) {
				trailPaths[hue].push(new Path2D());
				trailUsed[hue].push(false);
			}
		}
		// the Kamuro's secondary crackle: a few tiny pops where the spark ends (each one has its own number of flares, spread and
		// time, and every little flare goes out at its own moment). Version 3: about a fifth of the little flares linger longer
		// than the rest (the crackle does not all go out together), and they keep going after the spark itself has died.
		const drawPop = (sp: Spark, px: number, py: number) => {
			const win = ver >= 3 && b.kind === 'kamuro' ? 1.8 : 1;
			if (!(sp.pop && u > sp.pop && u < sp.pop + sp.pw * win)) return;
			const q = (u - sp.pop) / sp.pw;
			if (ver >= 3 && b.kind === "kamuro" && q < 0.12) {
				// a brief flash at the head as the crackle starts
				ctx.globalAlpha = 1 - q / 0.12;
				dot(ctx, 0, px, py, 0.3, 2.8);
			}
			for (let i = 0; i < sp.pn; i++) {
				// (version 1: every little flare lives the whole time, in the same ring, and they all go out together)
				const linger = ver >= 3 && hash(sp.ph, i * 5 + 7) < 0.2;
				const life = legacy ? 1 : linger ? 1 + 0.8 * hash(sp.ph, i * 5 + 8) : 0.35 + 0.65 * hash(sp.ph, i * 5 + 1);
				if (q >= life) continue;
				const r = q / life;
				const ang = sp.ph + (TAU * i) / sp.pn + (legacy ? 0 : (hash(sp.ph, i * 5 + 2) - 0.5) * 0.9);
				const reach = legacy ? 1 : 0.55 + 0.9 * hash(sp.ph, i * 5 + 3);
				const rr = b.R * sp.pr * reach * Math.sqrt(r) + 3;
				ctx.globalAlpha = 1 - r * r;
				const fx = px + Math.cos(ang) * rr;
				const fy = py + Math.sin(ang) * rr + (legacy ? 0 : r * b.R * 0.03);
				const fs = legacy ? 2.4 : (ver >= 3 ? 0.8 : 1.5) * (1 + hash(sp.ph, i * 5 + 4));
				if (ver >= 3 && hash(sp.ph, i * 5 + 9) < 0.5) {
					// version 3: about half of the little flares are silver white, the rest golden yellow
					silver ??= makeSprite(bwRamp ? 'rgb(255, 255, 255)' : 'rgb(226, 233, 246)');
					const d = fs * 2.8;
					ctx.drawImage(silver, fx - d / 2, fy - d / 2, d, d);
				} else dot(ctx, ver >= 3 && hash(sp.ph, i * 5 + 9) < 0.75 ? 5 : 0, fx, fy, 0.5, fs); // of the rest, half (a quarter of all) amber orange and half golden yellow
			}
		};
		for (const sp of b.sparks) {
			if (u >= sp.life || u < sp.delay) continue;
			const fade = 1 - Math.pow(u / sp.life, b.fp);
const cu = b.shift ? Math.min(1, Math.max(0, u + (sp.k - 1) * 0.8)) : u * b.cs; // the colour's age (version 3: each flare a little ahead or behind)
const hue: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 = b.tint && !sp.star ? ((b.tint === 16 ? (hash(sp.ph, 77) < 0.65 ? 6 : 15) : b.tint) as 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15) : ver >= 3 && b.kind === "kamuro" && !sp.star && hash(sp.ph, 61) < 0.1 ? 4 : ver >= 3 && b.kind === "kamuro" && !sp.star && hash(sp.ph, 61) < 0.35 ? 5 : b.shift && !sp.star ? 2 : b.mode === 'shift' ? (u < 0.42 ? 0 : 1) : sp.hue;
			// this spark's own clock (the inner layer of a Farfalle starts later), slowed a little for the grand one
			const su = ((u - sp.delay) / (1 - sp.delay)) * (grand ? 0.85 : 1);
			if (sp.star) {
				// a glittering star: it blinks on its own
				if (u < 0.12) continue;
				const tw = Math.abs(Math.sin(b.age * 2.1 + sp.ph * 3));
				ctx.globalAlpha = Math.min(1, peak * fade * Math.pow(tw, 3) * 1.3);
				const [sx, sy] = where(b, sp, su, dx0, dy0);
				dot(ctx, 1, sx, sy, 0.85, 2.2);
				continue;
			}
			// a blinking, glittering tail
if (b.blink) {
				const cyc = Math.floor(b.age * 14 + sp.ph * 5);
				if (ver >= 3 && b.kind === 'brocade') {
					// version 3: every flare begins to shimmer at its own moment (30 to 75 % of the life), and the shimmer grows from
					// a rare dropout to a strong one over a quarter of the life, instead of all of them starting at once
					const onset = 0.3 + 0.45 * hash(sp.ph, 71);
					if (u > onset && cyc % 2 === 0 && hash(sp.ph, cyc) < Math.min(1, (u - onset) / 0.25) * 0.9) continue;
				} else if (u > 0.35 && cyc % 2 === 0) continue;
			}
			// the head: a soft glowing dot that flickers as it burns down and shrinks a little as it cools
			const flick = 1 - 0.3 * u * (0.5 + 0.5 * Math.sin(b.age * (10 + sp.ph * 2) + sp.ph * 7));
			const [px, py] = where(b, sp, su, dx0, dy0);
			// sparks still close to the centre are dimmed, so the first moment of a burst is a flash and not a white blob
			const near = Math.min(1, Math.hypot(px - b.x - dx0, py - b.y - dy0) / (b.R * 0.3));
			// (a streak's head dims quickly; its path stays behind it)
const headFade = b.streak && !sp.head ? Math.exp(-(u - sp.delay) / b.headTau) : 1;
ctx.globalAlpha = peak * (ver >= 3 && b.kind === "kamuro" && sp.pop && u < sp.pop + sp.pw * 0.3 ? Math.max(fade, 0.8) : ver >= 3 && b.kind === "brocade" ? Math.pow(fade, 0.5) : fade) * sp.dim * flick * (ver >= 3 && b.kind === "brocade" ? 0.12 + 0.88 * near : 0.3 + 0.7 * near) * headFade * (ver >= 3 && b.kind === "brocade" ? 1 - 0.25 * Math.max(0, 1 - u / 0.12) : 1); // version 3 Kamuro: the head stays bright until its crackle has started, so the crackle starts from it
if (ver >= 3 && b.kind === 'brocade') {
				// version 3: the heads are sharp (small, hard-edged, white-cored) at the break and soften as they begin to die:
				// the sharp one fades out over the first 55 % of the life while the soft one comes in
				const sharp = Math.max(0, 1 - u / 0.55);
				const a0 = ctx.globalAlpha;
				const d = b.size * (1.9 - 0.7 * u) * 2.8;
				if (sharp < 1) {
					ctx.globalAlpha = a0 * (1 - 0.7 * sharp);
					ctx.drawImage(sprites[hue][step(cu)], px - d / 2, py - d / 2, d, d);
				}
				if (sharp > 0) {
					ctx.globalAlpha = a0 * sharp;
					ctx.drawImage(spritesSharp[hue][step(cu)], px - d * 0.5, py - d * 0.5, d, d);
				}
				ctx.globalAlpha = a0;
			} else dot(ctx, hue, px, py, cu, b.size * (sp.head ? 1.7 - 0.5 * u : 1.1 - 0.4 * u));
			// the trail: one continuous line behind the head, fading into the dark. Its segments are collected per step
			// (all the sparks together) and stroked once, which is much cheaper than drawing each one.
			if (b.trail) {
			// version 3 Chrysanthemum: only a third of the flares draw their line in the first moments; the others fade theirs in (group 3)
			const lh = b.shift && !sp.head && u < 0.2 && hash(sp.ph, 41) > 0.33 ? 3 : hue;
				let qx = px;
				let qy = py;
				for (let k = 1; k <= b.trail; k++) {
					// where the wind was when this part of the trail was made, so the older parts stay where it carried them
					const back = (k * b.tstep * b.dur) / ((grand ? 0.85 : 1) * (1 - sp.delay));
					const [wx, wy] = windAt(Math.max(b.t0, t - back));
					const [tx, ty] = where(b, sp, Math.max(0, su - k * b.tstep), wx - b.gx, wy - b.gy, k * b.tstep);
					// the Brocade (version 3): the part of each line near the core goes out quickly after the break (the lines no longer
					// converge on a glowing dot at the centre); the cut grows from 0 at 3 % of the life to 12 % of the path at 10 %
					if (ver >= 3 && b.kind === "brocade" && su - k * b.tstep < 0.12 * Math.min(1, Math.max(0, (u - 0.03) / 0.07))) {
						qx = tx;
						qy = ty;
						continue;
					}
					// version 3 Kamuro: as the flare dies, its tail side comes apart into separate small dots (the line is kept near the
					// head), and the dots go out one by one
if (ver >= 3 && b.kind === 'kamuro') {
						const dd = Math.min(1, Math.max(0, (u / sp.life - 0.4) / 0.5));
						if (k > b.trail * (1 - 0.85 * dd)) {
							if (hash(sp.ph, k + 300) >= dd * 0.7) {
								ctx.globalAlpha = peak * 0.55 * Math.sqrt(Math.max(0, fade)) * (0.55 + 0.45 * hash(sp.ph, k + 400)); // (fainter than the head, so they do not compete with it)
								dot(ctx, hue, tx, ty + b.R * 0.04 * dd * dd * (0.5 + hash(sp.ph, k + 500)), cu, 0.9 + 0.7 * hash(sp.ph, k + 600));
							}
							qx = tx;
							qy = ty;
							continue;
						}
					}
					if (Math.hypot(qx - tx, qy - ty) >= 0.8) {
						const path = trailPaths[lh][k - 1];
						path.moveTo(qx, qy);
						path.lineTo(tx, ty);
						trailUsed[lh][k - 1] = true;
					}
					qx = tx;
					qy = ty;
				}
				// a streak's older path comes apart into tiny embers: each has its own moment to go out (so they go out one by
				// one), they flicker, and they fall a little under gravity as they die
				if (b.streak) {
					const dj = 0.014;
					const jEnd = Math.floor((su - b.trail * b.tstep) / dj);
					const jStart = Math.max(0, Math.floor((su - b.ember) / dj));
					const grandScale = (grand ? 0.85 : 1) * (1 - sp.delay);
					const left = Math.pow(1 - u, 1.2);
					for (let j = jStart; j <= jEnd; j++) {
						const age = su - j * dj;
						if (b.shift && hash(sp.ph, j + 3) > 0.45) continue; // sparse: fewer than half of the points of the old path stay as dots
						const life = b.ember * (0.2 + 0.8 * hash(sp.ph, j));
						if (age >= life) continue;
						const [wx, wy] = windAt(Math.max(b.t0, t - (age * b.dur) / grandScale));
						const [ex, ey] = where(b, sp, j * dj, wx - b.gx, wy - b.gy, 0); // (no crinkle on the beads: they sit on the line and just fall)
ctx.globalAlpha = Math.min(1, peak * left * Math.pow(1 - age / life, 0.7) * (0.55 + 0.45 * Math.sin(b.age * 17 + hash(sp.ph, j + 99) * 40)) * 0.8 * (1 + 0.9 * beadK));
						dot(ctx, hue, ex, ey + b.R * 0.9 * age * age * (b.shift ? 0.8 + 0.4 * hash(sp.ph, j + 7) : 1), cu, b.shift ? 1.4 : 1.1);
					}
				}
			}
			ctx.globalAlpha = peak * fade * sp.dim;
			// some flares split in two, which then drift apart
			if (sp.split && u > 0.42) {
				const off = b.R * 0.08 * ((u - 0.42) / 0.58);
				dot(ctx, hue, px + off * Math.cos(sp.a + 1.5), py + off * Math.sin(sp.a + 1.5), u, b.size * 0.8);
				dot(ctx, hue, px - off * Math.cos(sp.a + 1.5), py - off * Math.sin(sp.a + 1.5), u, b.size * 0.8);
			}
				drawPop(sp, px, py);
		}
		if (ver >= 3 && b.kind === 'kamuro') {
			for (const sp of b.sparks) {
				if (!sp.pop || u < sp.life) continue;
				const su = ((u - sp.delay) / (1 - sp.delay)) * (grand ? 0.85 : 1);
				const [px, py] = where(b, sp, su, dx0, dy0);
				drawPop(sp, px, py);
			}
		}
		// the Brocade (version 3): as a flare dies it comes apart into a cluster of tiny dots shed at its head over its last
		// stretch of life (55 to 85 % of it, each dot at its own moment). Every dot then falls the same way (straight down, with the
		// wind of the moment) but at its own speed, so the cluster stretches into a hanging streamer of separate dots, and each
		// dot fades out as it falls. They begin at the head, never along the old path near the core.
		if (ver >= 3 && b.kind === 'brocade') {
			for (const sp of b.sparks) {
				if (sp.star || sp.head || u < sp.life * 0.55 || u > sp.life + 0.3) continue;
				const hue: 0 | 1 = b.mode === 'shift' ? (u < 0.42 ? 0 : 1) : (sp.hue as 0 | 1);
				for (let i = 0; i < 6; i++) {
					const ts = sp.life * (0.55 + 0.3 * hash(sp.ph, i * 7 + 1)); // when this dot is shed (share of the burst's life)
					const age = u - ts;
					const span = 0.1 + 0.1 * hash(sp.ph, i * 7 + 2);
					if (age < 0 || age >= span) continue;
					const su = ((ts - sp.delay) / (1 - sp.delay)) * 1;
					if (su < 0) continue;
					const [hx, hy] = where(b, sp, su, dx0, dy0);
					const g = 0.4 + 1.2 * hash(sp.ph, i * 7 + 3); // its own speed of fall
					const x = hx + (hash(sp.ph, i * 7 + 4) - 0.5) * b.R * 0.04;
					const y = hy + (hash(sp.ph, i * 7 + 5) - 0.5) * b.R * 0.04 + b.R * 5 * g * age * age;
					ctx.globalAlpha = peak * 0.75 * Math.pow(1 - age / span, 1.2);
					dot(ctx, hue, x, y, Math.min(1, u * 0.6 + age), 0.7 + 0.5 * hash(sp.ph, i * 7 + 6));
				}
			}
		}
		// the pistil of the Peony with strobe: still white stars that blink on and off quickly (strobe), appearing from the middle out
		if (b.pistil) {
			silver ??= makeSprite(bwRamp ? 'rgb(255, 255, 255)' : 'rgb(226, 233, 246)');
			const grow = 1 + 0.12 * u;
			for (const st of b.pistil) {
				if (b.age < st.b || b.age > st.d + 0.4) continue;
				const env = Math.min(1, (b.age - st.b) / 0.15) * Math.min(1, (st.d + 0.4 - b.age) / 0.4);
				// a hard on-off flicker (about 40 % on, short soft edges), each blob at its own rate and phase, so the core boils and no whole-core flash happens
				const cyc = (st.f * b.age + st.ph / TAU) % 1;
				const tw = cyc < 0.4 ? 1 : cyc < 0.48 ? 1 - (cyc - 0.4) / 0.08 : 0.04;
				ctx.globalAlpha = Math.min(1, env * tw);
				const d = st.sz * 2.8;
				ctx.drawImage(silver, b.x + dx0 + st.x * grow - d / 2, b.y + dy0 + st.y * grow - d / 2, d, d);
			}
		}
		// stroke the trails: each step a little thinner and fainter than the one before it, so the line tapers and
		// dissolves into the dark
		if (N) {
			ctx.lineCap = 'round';
			const fadeB = 1 - Math.pow(u, b.fp);
for (let hue = 0; hue < 16; hue++) {
				for (let k = 0; k < N; k++) {
					if (!trailUsed[hue][k]) continue;
					// sharper lines: thinner, brighter near the head, fainter quicker toward the tail; in the first moments
					// of a burst (when all the lines overlap near the centre) they are dimmed
					// (a streak's line fades with its age, not with the head: it is the part that stays in the sky)
					ctx.globalAlpha = b.shift
						? peak * Math.pow(1 - u, 1.2) * 0.9 * (k === 0 ? 1 : k === 1 ? 0.75 : (b.kind === "brocade" ? 0.24 : 0.14) * Math.exp(-((k - 2) * b.tstep) / (b.kind === "brocade" ? 0.22 : 0.07))) * Math.min(1, 0.4 + u / 0.12) * (1 - 0.95 * beadK) // a cliff: bright for two steps behind the head, then a steep drop to a faint thread
						: b.streak
						? peak * Math.pow(1 - u, 1.2) * 0.9 * Math.exp(-((k + 1) * b.tstep) / b.tau) * Math.min(1, 0.4 + u / 0.12) * (1 - 0.95 * beadK)
						: peak * fadeB * 0.95 * ((ver >= 3 && (b.kind === "kamuro" || b.kind === "brocade")) ? (k === 0 ? 1 : k === 1 ? 0.75 : (b.kind === "brocade" ? 0.24 : 0.14) * Math.exp(-((k - 2) * b.tstep) / (b.kind === "brocade" ? 0.22 : 0.07))) : Math.pow(0.86, k)) * Math.min(1, 0.4 + u / 0.12) * (ver >= 3 && b.kind === "brocade" ? (1 - 0.25 * Math.max(0, 1 - u / 0.12)) * (0.3 + 0.7 * Math.exp(-Math.max(0, u - 0.04) / 0.06)) : 1); // Brocade version 3: the first streaks fade out fast after the spew (down to 30 % within about 0.3 s, then a faint hanging tail) // version 3 Kamuro: a cliff behind the head
					ctx.strokeStyle = luts[hue][step(u * b.cs)];
					if (hue === 3) ctx.globalAlpha *= Math.min(1, Math.max(0, (u - 0.02) / 0.16)); // two thirds of the flares: the line fades in over the first second
					ctx.lineWidth = b.shift ? Math.max(0.5, b.size * 0.45 * (1 - 0.75 * (k / N))) : (ver >= 3 && (b.kind === "kamuro" || b.kind === "brocade")) ? Math.max(0.5, b.size * 0.5 * (1 - 0.7 * (k / N))) : Math.max(0.5, b.size * (0.78 - 0.5 * (k / N)));
					ctx.stroke(trailPaths[hue][k]);
				}
			}
		}
	};

// ---- the finale's smoke (26 Nov 2026) ----
	// A giant compound explosion leaves smoke: neutral grey-white, irregular and organic (not a pattern repeated along the arc), only
	// for the finale. Each burst of the finale leaves one or two puffs where it opened. A puff is one of six cloud pictures, each made
	// once from a random cluster of many soft blobs and a few long wisps, and drawn with its own turn, flip, size, drift and strength,
	// so that no two look alike. A puff brightens for about a second (lit by the burst), then thins out as it drifts away on the
	// wind, swells and rises a little, and is gone in 8 to 12 s.
	interface Puff {
		x: number;
		y: number;
		r: number;
		tex: number;
		rot: number;
		flip: number;
		spin: number;
		age: number;
		life: number;
		vx: number;
		vy: number;
		peak: number;
		g0x: number;
		g0y: number;
	}
	let smokePuffs: Puff[] = [];
	const smokeTexs: HTMLCanvasElement[] = [];
	const SMOKE_TEXTURES = 6;
	const makeSmokeTexture = (): HTMLCanvasElement => {
		const S = 192;
		const c = document.createElement('canvas');
		c.width = c.height = S;
		const g = c.getContext('2d')!;
		const blob = (x: number, y: number, rx: number, ry: number, rot: number, a: number) => {
			g.save();
			g.translate(x, y);
			g.rotate(rot);
			g.scale(1, ry / rx);
			const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx);
			gr.addColorStop(0, `rgba(238, 240, 246, ${a})`);
			gr.addColorStop(0.55, `rgba(232, 235, 242, ${a * 0.45})`);
			gr.addColorStop(1, 'rgba(232, 235, 242, 0)');
			g.fillStyle = gr;
			g.beginPath();
			g.arc(0, 0, rx, 0, Math.PI * 2);
			g.fill();
			g.restore();
		};
		const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
		const ang = rnd(0, Math.PI);
		const sx = rnd(0.2, 0.32) * S;
		const sy = rnd(0.1, 0.22) * S;
		const at = (k: number): [number, number] => {
			const gx = gauss() * sx * k;
			const gy = gauss() * sy * k;
			return [S / 2 + gx * Math.cos(ang) - gy * Math.sin(ang), S / 2 + gx * Math.sin(ang) + gy * Math.cos(ang)];
		};
		for (let i = 0; i < 34; i++) {
			const [x, y] = at(1);
			const r = rnd(0.08, 0.24) * S;
			blob(x, y, r, r * rnd(0.55, 1), rnd(0, Math.PI), rnd(0.05, 0.16));
		}
		for (let i = 0; i < 4; i++) {
			// a long thin wisp
			const [x, y] = at(1.25);
			blob(x, y, rnd(0.2, 0.36) * S, rnd(0.03, 0.07) * S, ang + rnd(-0.6, 0.6), rnd(0.07, 0.14));
		}
		return c;
	};
	const spawnSmoke = (x: number, y: number, R: number) => {
		if (slowNow() || smokePuffs.length > 110) return;
		const unit = Math.min(w, h) / 800;
		const n = Math.random() < 0.5 ? 2 : 1;
		for (let i = 0; i < n; i++) {
			smokePuffs.push({
				x: x + rnd(-0.3, 0.3) * R,
				y: y + rnd(-0.25, 0.2) * R,
				r: R * rnd(0.65, 1.1) * (i === 0 ? 1 : 0.7),
				tex: Math.floor(Math.random() * SMOKE_TEXTURES),
				rot: rnd(0, Math.PI * 2),
				flip: Math.random() < 0.5 ? 1 : -1,
				spin: rnd(-0.04, 0.04),
				age: 0,
				life: rnd(8, 12),
				vx: rnd(-8, 8) * unit,
				vy: -rnd(2, 9) * unit,
				peak: rnd(0.1, 0.2),
				g0x: gx,
				g0y: gy,
			});
		}
	};
	const smokeOverlay = (ctx: CanvasRenderingContext2D, f: Frame) => {
		if (!smokePuffs.length) return;
		while (smokeTexs.length < SMOKE_TEXTURES) smokeTexs.push(makeSmokeTexture());
		const dt = Math.min(f.dt, 0.1);
		smokePuffs = smokePuffs.filter((p) => (p.age += dt) < p.life);
		const [wx, wy] = windAt(f.t);
		for (const p of smokePuffs) {
			const k = p.age / p.life;
			const rise = Math.min(1, p.age / 1.2); // it brightens as the burst lights it
			const fall = Math.pow(1 - Math.max(0, (p.age - 1.2) / (p.life - 1.2)), 1.6); // then thins out as it drifts away
			const a = p.peak * rise * fall;
			if (a < 0.004) continue;
			const d = 2 * p.r * (1 + 0.55 * k);
			ctx.save();
			ctx.globalAlpha = a;
			ctx.translate(p.x + p.vx * p.age + (wx - p.g0x) * 1.5, p.y + p.vy * p.age + (wy - p.g0y) * 1.5);
			ctx.rotate(p.rot + p.spin * p.age);
			ctx.scale(p.flip, 1);
			ctx.drawImage(smokeTexs[p.tex], -d / 2, -d / 2, d, d);
			ctx.restore();
		}
	};

	// ---- the paper lanterns (24 Nov 2026; the setting of the control bar, on or off) ----
	// With the lanterns on there are no fireworks: a few paper lanterns (80 % round, the rest Diwali lanterns) drift up through the
	// sky, carried a little by the same light wind, each with a flame that flickers gently. A click lets another one go. They are
	// drawn on the overlay layer, so they never disturb the fireworks' trail-fading picture.
	interface Lantern {
		x: number;
		y: number;
		z: number; // how near it is: about 0.35 (far, small, slow) to 1.2 (near, big)
		kind: number; // 0 round (Moon Ball), 1 Diwali (Akash Kandil), 2 sky (Khom Loi)
		tint: number;
		phase: number;
		age: number;
		leaving: boolean; // it is fading out (too many, or the lanterns were switched off)
		out: number; // seconds since it started leaving
pop: boolean; // released by a click: it swells in a little
drift?: number; // set when the lanterns are switched off: seconds since then; it floats away upward, faster and faster, and is not faded
		boost?: boolean; // it rose into view from the bottom when the lanterns were switched on: it climbs faster at first, then settles into the gentle drift
		release?: boolean; // one of the mass release (five quick clicks): a sky lantern drawn from a cached picture, not counted in the cap
	}
	let lanternsOn = false;
	let lanterns: Lantern[] = [];
	let lanternSeed = false; // the first handful is due
	let lanternIn = 6; // seconds until another floats up from below, when the sky has too few
	let lastGx = 0;
	let lastGy = 0;
const MAX_LANTERNS = 12;
	// The mass release (25 Nov 2026), after the Yi Peng festival in Chiang Mai, where thousands of lanterns are let go together and
	// rise at different speeds and brightnesses: five quick clicks with the lanterns on release about 40 sky lanterns ("chef's hat"),
	// staggered over about 6 seconds from below the bottom edge. The next one cannot start until 10 seconds after the last began.
	const RELEASE_COUNT = 40;
	let lanternClicks: number[] = []; // times of recent clicks, in ms
	let lastRelease = -1e9; // animation time when the last release began
let releaseQueue: { at: number; z: number; x: number; phase: number }[] = [];
	let seedQueue: { at: number }[] = []; // the first lanterns, when the setting is switched on: they rise one by one from the bottom
	// A release lantern is drawn from a cached picture of the sky lantern (three sizes), since there are many and most are small.
	const skySprites = new Map<string, HTMLCanvasElement>();
	const skySprite = (ppu: number, colourful: boolean): HTMLCanvasElement => {
		const key = `${ppu}${colourful}`;
		let sp = skySprites.get(key);
		if (sp) return sp;
		const size = Math.ceil(6.6 * ppu);
		sp = document.createElement('canvas');
		sp.width = sp.height = size;
		const c = sp.getContext('2d')!;
		c.translate(size / 2, size / 2);
		c.scale(ppu, ppu);
		let ph = 0.3;
		while (skyMirror(ph)) ph += 0.37; // a phase that is not mirrored (the picture is mirrored when drawn, if the lantern is)
		drawLantern(c, 2, 0, 0.6, 0, ph, colourful, 1);
		skySprites.set(key, sp);
		return sp;
	};
	const releaseLanterns = (f: Frame) => {
		lastRelease = f.t;
		for (let i = 0; i < RELEASE_COUNT; i++) {
			releaseQueue.push({
				at: f.t + rnd(0, 6.5),
				z: 0.28 + 0.9 * Math.pow(Math.random(), 1.7), // many small (far) ones and a few big (near) ones
				x: rnd(0.03, 0.97) * w,
				phase: Math.random() * 6.28,
			});
		}
		// a soft shimmer of quiet chimes while they rise
		for (let i = 0; i < 10; i++) f.fx({ kind: 'chime', pan: rnd(-0.9, 0.9), size: Math.random(), delay: i * 0.6 + rnd(0, 0.5), loud: 0.5 });
	};
	const lanternFlick = (t: number, p: number) => Math.max(0, Math.min(1, 0.5 + 0.26 * Math.sin(t * 3.7 + p) + 0.2 * Math.sin(t * 8.3 + p * 2.1) + 0.14 * Math.sin(t * 14 + p * 3.7) + 0.1 * Math.sin(t * 23 + p * 5.3)));

const addLantern = (x: number, y: number, pop: boolean, boost = false) => {
const live = lanterns.filter((l) => !l.leaving && !l.release);
		if (live.length >= MAX_LANTERNS) live[0].leaving = true; // the oldest one goes
		lanterns.push({
			x,
			y,
			z: pop ? rnd(0.4, 1.3) : rnd(0.35, 1.2), // a clicked one is any size, small to big
			kind: (() => {
				const r = Math.random(); // half round, a third sky lanterns, the rest Diwali lanterns
				return r < 0.5 ? 0 : r < 0.82 ? 2 : 1;
			})(),
			tint: Math.floor(Math.random() * 12), // (12, so that the round lanterns and the Akash Kandil, which use it modulo 3, each get every colour equally often)
			phase: Math.random() * 6.28,
			age: 0,
			leaving: false,
			out: 0,
			pop,
			boost,
		});
	};

	/** Moves the lanterns on a step (the wind carries them a little), and draws them. */
	const lanternOverlay = (ctx: CanvasRenderingContext2D, f: Frame) => {
		if (!lanternsOn && !lanterns.length) return;
		const unit = Math.min(w, h) / 800;
		const dt = Math.min(f.dt, 0.1);
		const dgx = gx - lastGx;
		const dgy = gy - lastGy;
		lastGx = gx;
		lastGy = gy;
		if (lanternsOn && lanternSeed) {
			lanternSeed = false;
let at = f.t + 0.3;
			for (let i = 0; i < 6; i++) {
				seedQueue.push({ at });
				at += rnd(0.7, 1.6);
			}
		}
		if (lanternsOn) {
			// when the sky has too few, another floats up from below now and then
			lanternIn -= dt;
			if (lanternIn <= 0) {
if (lanterns.filter((l) => !l.leaving && !l.release).length < 5) addLantern(rnd(0.1, 0.9) * w, h + 60 * unit, false);
				lanternIn = rnd(5, 10);
			}
		}
const colourful = f.palette.tip !== '#ffffff';
		if (seedQueue.length) {
			seedQueue = seedQueue.filter((q) => {
				if (f.t < q.at) return true;
				addLantern(rnd(0.08, 0.92) * w, h + 140 * unit, false, true);
				return false;
			});
		}
		if (releaseQueue.length) {
			releaseQueue = releaseQueue.filter((q) => {
				if (f.t < q.at) return true;
				const r0 = 46 * unit * q.z;
				lanterns.push({ x: q.x, y: h + 2.4 * r0, z: q.z, kind: 2, tint: 0, phase: q.phase, age: 0, leaving: false, out: 0, pop: false, release: true });
				return false;
			});
		}
		for (const l of lanterns) {
			l.age += dt;
if (l.leaving) l.out += dt;
			if (l.drift !== undefined) l.drift += dt;
			// it rises slowly (the far ones slower), sways, and is carried along by the wind, the near ones more
l.y -= (l.release ? (40 + 55 * l.z) * Math.min(1, l.age / 1.2) : (9 + 13 * l.z) * (l.boost ? 1 + 3 * Math.exp(-l.age / 6) : 1)) * (l.drift !== undefined ? 1 + 2.5 * Math.min(1, l.drift / 2) : 1) * unit * dt;
			l.x += dgx * (0.5 + 0.5 * l.z) + Math.sin(l.age * 0.5 + l.phase) * 5 * unit * l.z * dt;
			l.y += dgy * 0.4;
		}
lanterns = lanterns.filter((l) => l.y > -(0.05 * h + 4 * 46 * unit * l.z) && l.out < 1.6);
		const order = lanterns.slice().sort((a, b) => a.z - b.z); // the far ones first
		for (const l of order) {
			const grow = l.pop ? Math.min(1, 0.55 + l.age / 0.9) : 1;
			const r = 46 * unit * l.z * grow;
			const fadeIn = Math.min(1, l.age / 1.6);
const fadeOut = l.leaving ? Math.max(0, 1 - l.out / 1.5) : 1;
			if (l.release) {
				const ppu = r <= 24 ? 16 : r <= 44 ? 32 : 56;
				const sp = skySprite(ppu, colourful);
				const S = 6.6 * r;
				ctx.save();
				ctx.globalAlpha = (0.6 + 0.4 * Math.min(1, l.z)) * fadeIn * fadeOut * (0.82 + 0.18 * lanternFlick(f.t, l.phase));
				ctx.translate(l.x, l.y);
				ctx.rotate(Math.sin(l.age * 0.7 + l.phase * 1.3) * 0.05);
				if (skyMirror(l.phase)) ctx.scale(-1, 1);
				ctx.drawImage(sp, -S / 2, -S / 2, S, S);
				ctx.restore();
				continue;
			}
			ctx.save();
			ctx.globalAlpha = (0.6 + 0.4 * Math.min(1, l.z)) * fadeIn * fadeOut;
			ctx.translate(l.x, l.y);
			ctx.rotate(Math.sin(l.age * 0.7 + l.phase * 1.3) * 0.05);
			ctx.scale(r, r);
			drawLantern(ctx, l.kind, l.tint, lanternFlick(f.t, l.phase), f.t, l.phase, colourful, Math.min(1, r / 40));
			ctx.restore();
		}
	};

const frame = (f: Frame) => {
		const { ctx, palette } = f;
		emaDt += (Math.min(f.dt, 0.25) - emaDt) * 0.08;
		const unit = Math.min(w, h) / 800;
		prepare(palette);
		// a slow, changing wind
		// the wind setting eases to its new strength over about a second, in small steps (see windSegs)
		if (windGain !== windTarget && f.t - windSegT >= 0.2) {
			windGain += (windTarget - windGain) * 0.45;
			if (Math.abs(windGain - windTarget) < 0.03) windGain = windTarget;
			const [sx, sy] = windAt(f.t);
			windSegs.push({ t: f.t, g: windGain, bx: sx, by: sy });
			if (windSegs.length > 120) windSegs.splice(0, windSegs.length - 120);
			windSegT = f.t;
		}
		[gx, gy] = windAt(f.t);

		// the show goes on by itself
if (nextAt < 0) nextAt = f.t + 1.2;
		if (!lanternsOn && f.t >= nextAt) planNext(f.t); // (no new shows while the lanterns are on)
		if (swishAt > 0 && f.t >= swishAt) {
			f.fx({ kind: 'swish', pan: rnd(-0.9, 0.9), size: Math.random(), delay: 0 });
			swishAt = 0;
		}
		// now and then, when the sky is quiet, a ladi (a string of firecrackers) goes off close by: sound only, no picture
		// ("quiet" counts only bursts that are still young: an old one that is fading is not much of an explosion)
		if (ladiAt > 0 && f.t >= ladiAt) {
			const active = bursts.filter((b) => b.age < 3).length + shells.length;
			if (active <= 1 && queue.length === 0) {
				f.fx({ kind: 'ladi', pan: rnd(-0.8, 0.8), size: Math.random(), delay: 0 });
				lastLadi = f.t;
				ladiAt = 0;
			} else if (f.t > ladiAt + 9) {
				ladiAt = 0; // the sky stayed busy; skip this one
			}
		}
		queue = queue.filter((p) => {
if (f.t < p.at) return true;
			if (p.core && slowNow()) return false; // the extra core bursts of the finale are dropped on a slow device
			// the mild thud of the shell leaving its mortar: heard, never drawn
			f.fx({ kind: 'launch', pan: Math.max(-1, Math.min(1, (p.x / w - 0.5) * 1.6)), size: SIZE[p.kind], delay: 0.05 });
shells.push({ x: p.x, y: p.y, age: 0, dur: p.lead ?? LEAD, kind: p.kind, tint: p.tint, loud: p.loud, scale: p.scale, strict: p.strict, smoke: p.smoke });
			return false;
		});

		// the old drawing fades fairly quickly, so Peony stays crisp; the kinds that need trails draw them themselves
		// (in steps of at least 8%, because tiny steps round to nothing in 8-bit pixels and leave a faint ghost that never clears)
		ctx.globalCompositeOperation = 'source-over';
		fade += 1 - Math.exp(-f.dt * 14);
		if (fade >= 0.08) {
			ctx.fillStyle = rgba(palette.bg, fade);
			ctx.fillRect(0, 0, w, h);
			fade = 0;
		}
		ctx.globalCompositeOperation = 'lighter';

		// a twinkle where a burst is about to open (only in the last part of the wait)
		shells = shells.filter((s) => {
			s.age += f.dt;
			if (s.age >= s.dur) {
open(f, s.x, s.y, s.kind, false, s.tint, s.loud, s.scale, s.strict, s.smoke);
				return false;
			}
			if (s.age > s.dur - TWINKLE) {
				ctx.globalAlpha = 0.35 + 0.35 * Math.sin(s.age * 17) * Math.sin(s.age * 5);
				dot(ctx, 0, s.x, s.y, 0.6, 2);
			}
			return true;
		});

		bursts = bursts.filter((b) => {
			b.age += f.dt;
			if (b.age >= b.dur) return false;
			drawBurst(ctx, b, f.t);
			return true;
		});
		ctx.globalAlpha = 1;
		ctx.globalCompositeOperation = 'source-over';
	};

	return {
		name: 'Fireworks',
		gestures: { click: 'custom', wheel: 'zoom' },
		reset(ctx: CanvasRenderingContext2D, width: number, height: number, palette: Palette) {
			w = width;
			h = height;
			shells = [];
			bursts = [];
			queue = [];
			clicks = [];
			nextAt = -1;
			ladiAt = 0;
			lastLadi = -1e9;
				gx = 0;
				gy = 0;
				lastGx = 0;
				lastGy = 0;
lanterns = [];
releaseQueue = [];
				seedQueue = [];
				smokePuffs = [];
				lanternClicks = [];
				lanternSeed = lanternsOn;
				ctx.globalCompositeOperation = 'source-over';
			ctx.fillStyle = palette.bg;
			ctx.fillRect(0, 0, w, h);
		},
		draw: frame,
// the name of what is under the pointer, shown while the animation is paused (27 Nov 2026): the lanterns first (they are in
		// front), then the bursts, by the names on the lab page; of several bursts the one the pointer is deepest in
		nameAt(x: number, y: number) {
			const unit = Math.min(w, h) / 800;
			let best: string | null = null;
			let bd = Infinity;
			for (const l of lanterns) {
				const r = 46 * unit * l.z;
				const reach = (l.kind === 2 ? 1.35 : l.kind === 1 ? 1.5 : 1.1) * r;
				const d = Math.hypot(x - l.x, y - l.y);
				if (d < reach && d < bd) {
					bd = d;
					best = l.kind === 0 ? 'Moon Ball' : l.kind === 1 ? 'Akash Kandil' : 'Khom Loi';
				}
			}
			if (best) return best;
			const NAMES: Record<string, string> = { peony: 'Peony', brocade: 'Brocade', kamuro: 'Kamuro', chrysanthemum: 'Chrysanthemum', farfalle: 'Farfalle', strobe: 'Strobe', peonystrobe: 'Peony with strobe' };
			let br = Infinity;
			for (const b of bursts) {
				if (b.age >= b.dur) continue;
				const ratio = Math.hypot(x - (b.x + gx - b.gx), y - (b.y + gy - b.gy)) / b.R;
				if (ratio < 0.95 && ratio < br) {
					br = ratio;
					best = NAMES[b.kind] ?? null;
				}
			}
			return best;
		},
		// the lanterns setting from the control bar: off or on (24 Nov 2026; it replaced the wind setting, and the light wind stays)
		applySetting(state: string) {
			windTarget = 1;
			lanternsOn = state === 'on';
			if (lanternsOn) {
for (const l of lanterns) l.drift = undefined; // any lanterns still floating away stay and carry on as normal
				lanternSeed = lanterns.filter((l) => !l.leaving).length === 0;
				lanternIn = 6;
			} else {
for (const l of lanterns) l.drift = l.drift ?? 0; // they float away upward (no fading), and are removed once out of view
				releaseQueue = [];
				seedQueue = [];
				nextAt = -1; // the fireworks start again
			}
		},
		overlay(ctx: CanvasRenderingContext2D, f: Frame) {
lanternOverlay(ctx, f);
			smokeOverlay(ctx, f);
		},
click(x: number, y: number, f: Frame) {
			if (lanternsOn) {
// with the lanterns on, a click lets one go (at most about two a second); five quick clicks start the mass release
				const t0 = performance.now();
				lanternClicks.push(t0);
				if (lanternClicks.length > 5) lanternClicks.shift();
				if (lanternClicks.length === 5 && t0 - lanternClicks[0] <= 2500 && f.t - lastRelease > 10) {
					lanternClicks = [];
					releaseLanterns(f);
					return;
				}
				if (t0 - lastClickBurst < 450) return;
				lastClickBurst = t0;
				addLantern(x, y, true);
				f.fx({ kind: 'chime', pan: Math.max(-1, Math.min(1, (x / w - 0.5) * 1.6)), size: Math.random(), delay: 0 });
				return;
			}
			// a click drops a random firework right there
			const now = performance.now();
			if (opts.only) {
				// (the lab page) a click fires one of the kind on show
				if (now - lastClickBurst < 400) return;
				lastClickBurst = now;
				open(f, x, y, opts.only, true);
				return;
			}
			clicks.push(now);
			if (clicks.length > 5) clicks.shift();
			// five quick clicks: the fifth is a Chrysanthemum (and then it rests for a while, so it is a surprise, not a switch)
			if (clicks.length === 5 && now - clicks[0] <= 2500 && f.t - lastFinale > 20) {
				clicks = [];
				lastGrand = f.t; // (the automatic Chrysanthemum then waits 30 s)
				lastFinale = f.t;
				track('zen-finale/fireworks');
				lastClickBurst = now;
cascade(f);
				return;
			}
			// at most about two a second, however fast the clicking
			if (now - lastClickBurst < 400) return;
			lastClickBurst = now;
open(f, x, y, pick<Kind>({ peonystrobe: 0.12, peony: 0.34, brocade: 0.22, kamuro: 0.26, farfalle: 0, strobe: 0.2, chrysanthemum: 0 }), true);
		},
	};
}
