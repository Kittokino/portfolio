import { track } from '../../lib/track';
// The Geminids (December): a dark sky, real bright stars, and the meteor shower that peaks around 13 to 14 December.
//
// What is modelled (so that it can be explained and read about on Wikipedia):
//  - The sky is a sphere of stars (RA and Dec). The Earth turns, so the stars rise and set: the sky rotates about the
//    celestial pole (here about 120 times faster than the real 15 degrees an hour, so it is visible and calm).
//  - Every meteor of a shower travels on a nearly parallel path, so by perspective they all seem to fly out of one point,
//    the RADIANT (near Castor, in Gemini). A meteor's trail is a great circle that leads away from the radiant, and it looks
//    shorter the closer it starts to the radiant (foreshortening: length = full length x sin(angle from the radiant)).
//  - Meteors are in the atmosphere, so they are fixed to the horizon, while the stars (and the radiant) turn behind them.
//  - Meteors arrive at random (a Poisson process), so there are clumps and gaps and it never repeats. Most are faint and a
//    few are bright (a power law of brightness); the brightest leave a glowing train. The rate follows the radiant's
//    altitude (the shower only shows well while its radiant is above the horizon, and best when it is high) and the width
//    of the view. A trickle of unrelated "sporadic" meteors comes from any direction.
//  - Radio hears more than the eye: a meteor's ionised trail reflects distant radio transmitters as a short ping with a
//    quick drop in pitch. Each bright meteor is heard as a ping, and now and then a ping has no flash (a meteor too faint to see).
//
// What the visitor can do (never explained): drag, or use the arrow keys, to turn the gaze across the sky (with a glide);
// the wheel changes the width of the view; a click on empty sky shoots a Geminid from the radiant through the click point; a click on a recent meteor traces its path backward as a faint line, and the
// lines of the shower's meteors meet at the radiant (the way astronomers find it).
//
// Artistic choices (not true to life): the sky turns about 120 times too fast; meteors come far more often than in a real
// night and last a little longer; star and radiant positions are approximate.
import type { Frame, Theme } from '../engine';
import type { Palette } from '../palettes';
import { CATALOGUE, CONSTELLATIONS } from './stars';
import { drawSaucer, saucerAccent, SAUCER_SIZE, SAUCER_NAMES } from './saucer-art';
import { drawCow } from './cow-art';
import { DEEPSKY } from './deepsky';

type V3 = [number, number, number]; // east, north, up (the horizon frame)

const DEG = Math.PI / 180;
const LAT = 35 * DEG; // the observer's latitude: a mid-northern place where Gemini is well placed in December
const SIN_LAT = Math.sin(LAT);
const COS_LAT = Math.cos(LAT);
const SKY_SPEEDUP = 120; // the sky turns 120 times faster than real
const SIDEREAL = 7.2921159e-5; // radians per second: one turn in a sidereal day
const RADIANT_RA = 112 * DEG; // the Geminid radiant (approximate)
const RADIANT_DEC = 32 * DEG; // (+32 degrees, RA 07h28m, from Wikipedia citing Moore and Rees 2011; NASA gives only "Gemini")
const SHOWER_RATE = 0.2; // visible shower meteors a second when the radiant is overhead and the view is 70 degrees wide
const SPORADIC_RATE = 0.025;
const TRACE_SECONDS = 14;
const HOVER_RADIUS = 30; // how near the pointer must be to a named star (in pixels at 800 px of height) to reveal its name
/**
 * Radio sources: invisible to the eye, heard (and named) when the pointer, which acts as the antenna, is near. Positions
 * (J2000, degrees) from memory, to be checked: Cassiopeia A (the remains of a star that exploded about 350 years ago),
 * Cygnus A (a galaxy, one of the brightest radio sources), PSR B0329+54 (a pulsar that ticks about 1.4 times a second).
 */
const RADIO: { name: string; sub: string; ra: number; dec: number; kind: 'swell' | 'pulsar' }[] = [
	{ name: 'Cassiopeia A', sub: 'A radio source: a supernova remnant', ra: 350.86, dec: 58.81, kind: 'swell' },
	{ name: 'Cygnus A', sub: 'A radio source: a distant galaxy', ra: 299.87, dec: 40.73, kind: 'swell' },
	{ name: 'PSR B0329+54', sub: 'A radio source: a pulsar, a spinning neutron star', ra: 53.25, dec: 54.58, kind: 'pulsar' },
];
const PULSAR_PERIOD = 0.7145; // seconds (not sped up: the ticks are the real rate)
/** The north pole of the Milky Way's plane and the galactic centre (J2000, degrees): the galactic radio glow is strongest in the plane and toward the centre. */
const GAL_POLE = { ra: 192.86, dec: 27.13 };
const GAL_CENTRE = { ra: 266.4, dec: -28.94 };
// Dashing Dolly's exit when she is clicked (12 Dec 2026): a quick shimmy off the screen, in the direction she was travelling, instead of the
// straight dash the other saucers make. Set DOLLY_SHIMMY to false to put her back to exactly how she was (the dash with its streaks).
const DOLLY_SHIMMY = true;
const SHIMMY_SPEED = 1500; // px a second at full speed (the dash is 4600)
const SHIMMY_RATE = 16; // radians a second: about 2.5 shimmies a second
const SHIMMY_SWAY = 0.3; // how far she weaves from side to side, as a part of her radius
const SHIMMY_TILT = 0.35; // how far she tips each way, in radians
const SHIMMY_JELLY = 0.08; // how much she squashes and stretches as she goes
const TINT: Record<string, string> = { b: '195, 215, 255', w: '255, 255, 255', y: '255, 240, 205', o: '255, 205, 160', r: '255, 175, 140' };

interface Meteor {
	p0: V3; // where its path starts (a unit vector in the horizon frame)
	d: V3; // the direction it travels from there, away from the radiant (a unit tangent)
	len: number; // the length of its path, as an angle (radians)
	born: number;
	dur: number; // how long the flash takes
	mag: number; // brightness: lower is brighter
	q: number; // 0 to 1: how conspicuous it is
	shower: boolean;
	train: number; // seconds a glowing train lasts after it (0 for most)
	theta: number; // the angle from the radiant, for tracing back
}

interface Trace {
	p0: V3;
	d: V3;
	back: number; // how far back (radians) the line is drawn
	born: number;
}

const rnd = (a: number, b: number) => a + (b - a) * Math.random();
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V3): V3 => {
	const l = Math.hypot(a[0], a[1], a[2]) || 1;
	return [a[0] / l, a[1] / l, a[2] / l];
};
const gc = (p0: V3, d: V3, s: number): V3 => {
	const c = Math.cos(s);
	const sn = Math.sin(s);
	return [p0[0] * c + d[0] * sn, p0[1] * c + d[1] * sn, p0[2] * c + d[2] * sn];
};
const vec = (az: number, alt: number): V3 => [Math.cos(alt) * Math.sin(az), Math.cos(alt) * Math.cos(az), Math.sin(alt)];
const hexRgb = (hex: string) => {
	const n = parseInt(hex.slice(1), 16);
	return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
};

/** A steady pseudo-random number from 0 up to (not including) 1 for three whole numbers. */
const h3 = (a: number, b: number, c = 0): number => {
	let x = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1274126177);
	x = Math.imul(x ^ (x >>> 13), 1274126177);
	x ^= x >>> 16;
	return (x >>> 0) / 4294967296;
};

export function geminids(): Theme {
	let w = 0;
	let h = 0;
	// the stars
	let nStars = 0;
	let sCosRa = new Float32Array(0);
	let sSinRa = new Float32Array(0);
	let sCosDec = new Float32Array(0);
	let sSinDec = new Float32Array(0);
	let sMag = new Float32Array(0);
	let sPhase = new Float32Array(0);
	let sTint: string[] = [];
	// the named stars are the first CATALOGUE.length stars; their screen positions are kept each frame for the hover
	const nCat = CATALOGUE.length;
	// the named things the pointer can find: the stars, then the radio sources (which cannot be seen, only heard and named)
const deepBase = nCat + RADIO.length; // the deep-sky objects (clusters, nebula, galaxy) come after the stars and the radio sources
const nItems = deepBase + DEEPSKY.length;
const itemName: string[] = [...CATALOGUE.map((c) => c.name), ...RADIO.map((r) => r.name), ...DEEPSKY.map((d) => d.name)];
const itemSub: string[] = [...CATALOGUE.map((c) => CONSTELLATIONS[c.con].name), ...RADIO.map((r) => r.sub), ...DEEPSKY.map((d) => d.sub)];
	const catX = new Float32Array(nItems);
	const catY = new Float32Array(nItems);
	const catVis = new Uint8Array(nItems);
	const catIndex = new Map<string, number>(CATALOGUE.map((c, i) => [c.name, i]));
	let hoverStar = -1; // the named star the pointer is near (or that was tapped), and how far its label has faded in
	let hoverAmt = 0;
	let pinStar = -1;
	let pinUntil = 0;
	const conAmt: Record<string, number> = {}; // how far each constellation's figure has faded in
	// the view
	let az = 85 * DEG; // where the gaze points (azimuth from north, clockwise) and how high
	let alt = 38 * DEG;
	let vAz = 0;
	let vAlt = 0;
	let dragged = false;
	let fov = 70 * DEG; // the width of the view
	let fovTarget = 70 * DEG;
	let theta0 = 0; // the sidereal time at the start
	// the sky's events
	let meteors: Meteor[] = [];
	let traces: Trace[] = [];
	let nextPing = 0;
	let nextRadio = 0;
	let nextTick = 0;
	let started = false;
	// sprites
	const sprites = new Map<string, HTMLCanvasElement>();
	const sprite = (rgb: string): HTMLCanvasElement => {
		let c = sprites.get(rgb);
		if (!c) {
			c = document.createElement('canvas');
			c.width = c.height = 32;
			const g = c.getContext('2d')!;
			const body = g.createRadialGradient(16, 16, 0, 16, 16, 16);
			body.addColorStop(0, `rgba(${rgb}, 1)`);
			body.addColorStop(0.25, `rgba(${rgb}, 0.85)`);
			body.addColorStop(0.55, `rgba(${rgb}, 0.16)`);
			body.addColorStop(1, `rgba(${rgb}, 0)`);
			g.fillStyle = body;
			g.fillRect(0, 0, 32, 32);
			const core = g.createRadialGradient(16, 16, 0, 16, 16, 5);
			core.addColorStop(0, 'rgba(255, 255, 255, 0.8)');
			core.addColorStop(1, 'rgba(255, 255, 255, 0)');
			g.fillStyle = core;
			g.fillRect(0, 0, 32, 32);
			sprites.set(rgb, c);
		}
		return c;
	};

		// ---- the telescope (22 Nov 2026): a lens that follows the pointer and shows the sky magnified (1 = off, 5 or 25) ----
		let lensZoom = 1;
		let lensX = 0;
		let lensY = 0;
		let lensAmt = 0;
		let lockStar = -1; // the named star the lens is locked onto (the magnetic lock-on), or -1
		let lensSeen = false;
		let lastTheta = 0;
		let skyClock = 0; // the sky's own time (it stops while the telescope is on)
		let skyRate = 1;
		let tagStar = -1; // the named star at the middle of the lens, whose name is shown beside the ring, and how far it has faded in
		let tagAmt = 0;
		let scrX = new Float32Array(0); // where each star was drawn this frame (kept only while the lens is on)
		let scrY = new Float32Array(0);
		let scrA = new Float32Array(0);
		let scrD = new Float32Array(0);
		let scrOk = new Uint8Array(0);
		type LensSeg = { ax: number; ay: number; bx: number; by: number; q: number; fade: number; head: boolean };
		let lensSegs: LensSeg[] = [];

		const buildStars = () => {
		const faint = 5000;
		nStars = faint + nCat;
		sCosRa = new Float32Array(nStars);
		sSinRa = new Float32Array(nStars);
		sCosDec = new Float32Array(nStars);
		sSinDec = new Float32Array(nStars);
		sMag = new Float32Array(nStars);
		sPhase = new Float32Array(nStars);
		sTint = new Array(nStars);
		const tints = ['255, 255, 255', '235, 242, 255', '255, 246, 232', '210, 226, 255'];
		for (let i = 0; i < nStars; i++) {
			let ra: number;
			let sinDec: number;
			let mag: number;
			let tint: string;
			if (i < nCat) {
				const c = CATALOGUE[i];
				ra = c.ra * 15 * DEG;
				sinDec = Math.sin(c.dec * DEG);
				mag = c.mag;
				tint = TINT[c.tint];
			} else {
				ra = Math.random() * Math.PI * 2;
				sinDec = Math.random() * 2 - 1; // uniform over the sphere
				// the unnamed fainter stars: many faint and few bright (the number up to a magnitude grows about 3.2 times a magnitude)
				mag = 3.4 + Math.log10(1 + Math.random() * (Math.pow(10, 0.5 * 2.4) - 1)) / 0.5;
				tint = tints[Math.floor(Math.random() * tints.length)];
			}
			sCosRa[i] = Math.cos(ra);
			sSinRa[i] = Math.sin(ra);
			sSinDec[i] = sinDec;
			sCosDec[i] = Math.sqrt(1 - sinDec * sinDec);
			sMag[i] = mag;
			sPhase[i] = Math.random() * 6.283;
			sTint[i] = tint;
		}
	};

	/** The sky's turn: the local sidereal time (radians) at animation time t. */
	const lst = (t: number) => theta0 + SIDEREAL * SKY_SPEEDUP * t;

	/** A point in the equatorial sky as a unit vector in the horizon frame, at sidereal time theta. */
	const toHorizon = (cosRa: number, sinRa: number, cosDec: number, sinDec: number, cosT: number, sinT: number): V3 => {
		const cosH = cosT * cosRa + sinT * sinRa; // the hour angle is theta minus the right ascension
		const sinH = sinT * cosRa - cosT * sinRa;
		return [-cosDec * sinH, sinDec * COS_LAT - cosDec * SIN_LAT * cosH, sinDec * SIN_LAT + cosDec * COS_LAT * cosH];
	};

	// the camera, set once a frame
	let camV: V3 = [0, 1, 0];
	let camR: V3 = [1, 0, 0];
	let camU: V3 = [0, 0, 1];
	let focal = 1;
	let radiant: V3 = [0, 1, 0];

	const setCamera = () => {
		camV = vec(az, alt);
		camR = norm(cross(camV, [0, 0, 1]));
		camU = cross(camR, camV);
		focal = w / 2 / Math.tan(fov / 2);
	};

	/** Project a unit vector to the screen, or return false if it is behind the viewer. */
	const out: [number, number] = [0, 0];
	const project = (p: V3): boolean => {
		const z = dot(p, camV);
		if (z < 0.05) return false;
		out[0] = w / 2 + (focal * dot(p, camR)) / z;
		out[1] = h / 2 - (focal * dot(p, camU)) / z;
		return true;
	};

	/** The direction in the sky of a screen point. */
	const unproject = (x: number, y: number): V3 =>
		norm([
			camV[0] + (camR[0] * (x - w / 2)) / focal + (camU[0] * (h / 2 - y)) / focal,
			camV[1] + (camR[1] * (x - w / 2)) / focal + (camU[1] * (h / 2 - y)) / focal,
			camV[2] + (camR[2] * (x - w / 2)) / focal + (camU[2] * (h / 2 - y)) / focal,
		]);

	// ---- the real deep-sky objects (see deepsky.ts) ----
	const DS = DEEPSKY.map((o) => {
		const bright: number[] = []; // the members a naked eye can see
		for (let i = 0; i < o.stars.length; i += 3) if (o.stars[i + 2] < 6.3) bright.push(o.stars[i], o.stars[i + 1], o.stars[i + 2]);
		return { o, cr: Math.cos(o.ra * DEG), sr: Math.sin(o.ra * DEG), cd: Math.cos(o.dec * DEG), sd: Math.sin(o.dec * DEG), bright };
	});
	/**
	 * Draw an object's glow (a schematic shape, not a photograph): an oval of the object's real size and position angle, and its
	 * smaller blobs. zoom 1 is the sky as it is; in the lens, zoom is the magnification and (lx, ly) the middle of the lens.
	 * Returns where the object's middle is drawn, or null if it is not in view.
	 */
	const glowObj = (ctx: CanvasRenderingContext2D, k: number, zoom: number, alpha: number, rgb: string, cosT: number, sinT: number, lx = 0, ly = 0): [number, number] | null => {
		const d = DS[k];
		const o = d.o;
		const pc = toHorizon(d.cr, d.sr, d.cd, d.sd, cosT, sinT);
		if (pc[2] < 0.02 || !project(pc)) return null;
		const c0x = out[0];
		const c0y = out[1];
		const pn = toHorizon(d.cr, d.sr, Math.cos((o.dec + 0.25) * DEG), Math.sin((o.dec + 0.25) * DEG), cosT, sinT);
		if (!project(pn)) return null;
		const nx = ((out[0] - c0x) / 15) * zoom; // north, in pixels per arcminute
		const ny = ((out[1] - c0y) / 15) * zoom;
		const raE = (o.ra + 0.25 / Math.max(0.2, d.cd)) * DEG;
		const pe = toHorizon(Math.cos(raE), Math.sin(raE), d.cd, d.sd, cosT, sinT);
		if (!project(pe)) return null;
		const ex = ((out[0] - c0x) / 15) * zoom; // east
		const ey = ((out[1] - c0y) / 15) * zoom;
		const sx = zoom === 1 ? c0x : lx + zoom * (c0x - lx);
		const sy = zoom === 1 ? c0y : ly + zoom * (c0y - ly);
		const ppa = focal * (DEG / 60) * zoom;
		const tau = Math.PI * 2;
		// the oval
		const pa = o.pa * DEG;
		const ang = Math.atan2(Math.cos(pa) * ny + Math.sin(pa) * ey, Math.cos(pa) * nx + Math.sin(pa) * ex);
		const rad = o.maj * 0.5 * ppa;
		if (rad > 1) {
			const a0 = alpha * o.glow * (o.blobs ? 0.5 : 1);
			ctx.save();
			ctx.translate(sx, sy);
			ctx.rotate(ang);
			ctx.scale(1, o.min / o.maj);
			const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rad);
			g.addColorStop(0, `rgba(${rgb}, ${Math.min(1, a0)})`);
			g.addColorStop(0.5, `rgba(${rgb}, ${Math.min(1, a0) * 0.4})`);
			g.addColorStop(1, `rgba(${rgb}, 0)`);
			ctx.globalAlpha = 1;
			ctx.fillStyle = g;
			ctx.beginPath();
			ctx.arc(0, 0, rad, 0, tau);
			ctx.fill();
			ctx.restore();
		}
		// the smaller blobs (the core of a nebula or a galaxy, the two clusters of a pair, a companion galaxy)
		for (const [de, dnn, r, s] of o.blobs ?? []) {
			const bx = sx + de * ex + dnn * nx;
			const by = sy + de * ey + dnn * ny;
			const br = Math.max(1.5, r * ppa);
			const a1 = Math.min(1, alpha * s * o.glow);
			const g = ctx.createRadialGradient(bx, by, 0, bx, by, br);
			g.addColorStop(0, `rgba(${rgb}, ${a1})`);
			g.addColorStop(0.5, `rgba(${rgb}, ${a1 * 0.35})`);
			g.addColorStop(1, `rgba(${rgb}, 0)`);
			ctx.globalAlpha = 1;
			ctx.fillStyle = g;
			ctx.beginPath();
			ctx.arc(bx, by, br, 0, tau);
			ctx.fill();
		}
		return [sx, sy];
	};

	const minAlt = () => Math.max(10 * DEG, Math.atan(Math.tan(fov / 2) * (h / w)) - 4 * DEG);

	// ---- meteors ----
	const spawn = (f: Frame, shower: boolean, visible = true, forceMag?: number) => {
		// the start of the path is somewhere in view (so the rate we see does not depend on where we look)
		let p0: V3 = [0, 0, 1];
		for (let tries = 0; tries < 8; tries++) {
			p0 = unproject(rnd(-0.05, 1.05) * w, rnd(-0.05, 1.05) * h);
			if (p0[2] > 0.03) break;
		}
		if (p0[2] <= 0.03) return;
		let d: V3;
		let len: number;
		let theta = 0;
		if (shower) {
			// away from the radiant along the great circle through it, and shorter the nearer to the radiant (foreshortening)
			const rp: V3 = [radiant[0] - p0[0] * dot(radiant, p0), radiant[1] - p0[1] * dot(radiant, p0), radiant[2] - p0[2] * dot(radiant, p0)];
			const sinT = Math.hypot(rp[0], rp[1], rp[2]);
			if (sinT < 0.05) return;
			d = norm([-rp[0], -rp[1], -rp[2]]);
			len = Math.max(2 * DEG, rnd(24, 38) * DEG * sinT);
			theta = Math.acos(Math.max(-1, Math.min(1, dot(radiant, p0))));
		} else {
			const r = norm(cross(p0, [rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)]));
			d = r;
			len = rnd(8, 28) * DEG;
		}
		// brightness: many faint, few bright (the number up to a magnitude grows about 2.4 times a magnitude)
		const mag = forceMag ?? -3 + Math.log(1 + Math.random() * (Math.pow(2.4, 6) - 1)) / Math.log(2.4);
		const q = Math.max(0.1, Math.min(1, (3.6 - mag) / 6.6));
		const dur = (0.5 + 0.9 * Math.min(1, len / (30 * DEG))) * rnd(0.85, 1.15);
		const train = mag < -0.6 ? rnd(2, 5) : 0;
		meteors.push({ p0, d, len, born: f.t, dur, mag, q, shower, train, theta });
		if (meteors.length > 90) meteors.splice(0, meteors.length - 90); // (the meteor storm has up to about 50 at once)
		// radio hears the bright ones as a ping
		if (visible && mag < 2.4) {
			const mid = gc(p0, d, len / 2);
			f.fx({ kind: 'ping', pan: project(mid) ? Math.max(-1, Math.min(1, (out[0] / w - 0.5) * 1.8)) : 0, size: Math.min(1, (2.4 - mag) / 5.4), delay: dur * 0.45 });
		}
	};

	// ---- a click on empty sky shoots a Geminid (12 Dec 2026, Supreo's idea) ----
	// The meteor flies along the great circle from the radiant through the clicked point and on, away from the radiant, exactly like the
	// shower's own, so tracing it back still leads to the radiant. It starts a little before the click (never before the radiant), is
	// bright, and has a train and a radio ping. A short rest between shots keeps quick clicking from flooding the sky.
	let lastShot = -9;
	const shoot = (f: Frame, x: number, y: number) => {
		if (f.t - lastShot < 0.25) return;
		const p = unproject(x, y);
		if (p[2] <= 0.03) return; // the ground
		lastShot = f.t;
		const dr = dot(radiant, p);
		const rp: V3 = [radiant[0] - p[0] * dr, radiant[1] - p[1] * dr, radiant[2] - p[2] * dr];
		const sinT = Math.hypot(rp[0], rp[1], rp[2]);
		const theta = Math.acos(Math.max(-1, Math.min(1, dr)));
		let d: V3;
		let len: number;
		if (sinT < 0.05) {
			// the click is on the radiant (or exactly opposite it): any direction will do
			d = norm(cross(p, [rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)]));
			len = 6 * DEG;
		} else {
			d = norm([-rp[0], -rp[1], -rp[2]]);
			len = Math.max(6 * DEG, rnd(24, 38) * DEG * sinT); // shorter the nearer the radiant, as for the others
		}
		const lead = Math.min(len * 0.5, theta * 0.75);
		const p0 = gc(p, d, -lead);
		const sl = Math.sin(lead);
		const cl = Math.cos(lead);
		const d0: V3 = [p[0] * sl + d[0] * cl, p[1] * sl + d[1] * cl, p[2] * sl + d[2] * cl]; // the direction of travel at p0
		const mag = rnd(-3, -0.8);
		const q = Math.max(0.1, Math.min(1, (3.6 - mag) / 6.6));
		const dur = (0.5 + 0.9 * Math.min(1, len / (30 * DEG))) * rnd(0.85, 1.15);
		meteors.push({ p0, d: d0, len, born: f.t, dur, mag, q, shower: true, train: rnd(2, 5), theta: Math.acos(Math.max(-1, Math.min(1, dot(radiant, p0)))) });
		if (meteors.length > 90) meteors.splice(0, meteors.length - 90);
		const mid = gc(p0, d0, len / 2);
		f.fx({ kind: 'ping', pan: project(mid) ? Math.max(-1, Math.min(1, (out[0] / w - 0.5) * 1.8)) : 0, size: Math.min(1, (2.4 - mag) / 5.4), delay: dur * 0.45 });
	};

	// ---- the flying saucers (24 Nov 2026; the setting of the control bar, on or off) ----
	// Four cute shapes cross the sky at random, and some come toward the visitor (they grow). They live in the sky's own frame, so
	// dragging the sky carries them with it. Clicking one makes it scoot: a quick wind-up, then it shoots off the screen.
	interface Saucer {
		kind: number; // the design, 0 to 3, or 4 for the abducted cow
		tint: number; // the colour, 0 to 3
		p0: V3;
		d: V3;
		rate: number; // radians per second along its path
		age: number;
		life: number; // seconds until it scoots off by itself
		s0: number; // its half-width at the start, in pixels
		grow: number; // how fast it grows (it comes toward you): 0 for the ones that cross
		phase: number;
		state: 0 | 1 | 2; // 0 flying, 1 winding up to scoot, 2 gone in a flash
		st: number; // seconds in this state
		dist: number; // how far it has scooted (pixels)
		dx: number; // the direction of the scoot on the screen
		dy: number;
		sx: number; // where it was drawn last (screen), and its size
		sy: number;
		r: number;
		vx: number; // its recent speed on the screen (pixels per second)
		shown: boolean;
		fleet?: boolean; // one of the visit (leaves dust, may shoot, may be hit)
		hitT?: number; // animation time when it was last hit by a bolt (it shakes for a moment)
		grace?: number; // seconds it is kept even if it is off the screen (the saucers of the visit start well outside it)
	}
	let saucersOn = false;
	let saucers: Saucer[] = [];
	let saucerIn = 1.5; // seconds until the next one appears
	let fclicks: number[] = []; // times of recent clicks, in ms
	let lastFinale = -1e9; // animation time when the last finale began
	let stormQueue: { at: number; mag: number }[] = []; // the meteors of the storm that are still to come
	let stormT = -1; // animation time when the storm began (-1: none)
	let cowIn = 30; // seconds until the cow next drifts through (about once a minute or two, one at a time)

	const spawnSaucer = (f: Frame) => {
		const unit = Math.min(w, h) / 800;
		const approach = Math.random() < 0.34;
		const pickK = Math.random();
		const forced = typeof location !== 'undefined' ? /[?&]saucer=([0-35])/.exec(location.search) : null; // (?saucer=0 to 3 in the address: only that design, for looking at one and for testing)
		const kind = forced ? +forced[1] : pickK < 0.23 ? 0 : pickK < 0.44 ? 1 : pickK < 0.65 ? 2 : pickK < 0.84 ? 5 : 3; // Tin Bonnet, lander, bubble, Dashing Dolly, and the rarer, bigger mothership
		const tint = Math.floor(Math.random() * 4);
		const phase = Math.random() * 6.28;
		if (approach) {
			// it comes toward you: it starts small, somewhere in the sky in view, and grows
			let p0: V3 = [0, 0, 1];
			for (let tries = 0; tries < 8; tries++) {
				p0 = unproject(rnd(0.22, 0.78) * w, rnd(0.2, 0.62) * h);
				if (p0[2] > 0.1) break;
			}
			if (p0[2] <= 0.1) return;
			const life = rnd(7, 10);
			const d = norm(cross(p0, [rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)]));
			saucers.push({ kind, tint, p0, d, rate: (rnd(0.3, 0.9) * DEG) * (Math.random() < 0.5 ? 1 : -1), age: 0, life, s0: rnd(9, 13) * unit * SAUCER_SIZE[kind], grow: Math.log(kind === 3 ? rnd(5.5, 8) : rnd(9, 15)) / life, phase, state: 0, st: 0, dist: 0, dx: 0, dy: 0, sx: 0, sy: 0, r: 0, vx: 0, shown: false });
			f.fx({ kind: 'saucer', pan: 0, size: 0.8, delay: 0, dur: life });
			return;
		}
		// it crosses the sky from one side to the other
		const side = Math.random() < 0.5 ? -1 : 1;
		const y0 = rnd(0.14, 0.72) * h;
		const y1 = y0 + rnd(-0.16, 0.16) * h;
		const p0 = unproject(side < 0 ? -0.07 * w : 1.07 * w, y0);
		const p1 = unproject(side < 0 ? 1.07 * w : -0.07 * w, y1);
		if (p0[2] < 0.05 || p1[2] < 0.05) return;
		const dd = dot(p0, p1);
		const d = norm([p1[0] - p0[0] * dd, p1[1] - p0[1] * dd, p1[2] - p0[2] * dd]);
		const total = Math.acos(Math.max(-1, Math.min(1, dd)));
		const dur = rnd(7, 13);
		const size = rnd(16, 28) * unit * SAUCER_SIZE[kind];
		saucers.push({ kind, tint, p0, d, rate: total / dur, age: 0, life: dur + 0.5, s0: size, grow: 0, phase, state: 0, st: 0, dist: 0, dx: 0, dy: 0, sx: 0, sy: 0, r: 0, vx: 0, shown: false });
		f.fx({ kind: 'saucer', pan: side < 0 ? -0.7 : 0.7, size: Math.min(1, size / (30 * unit)), delay: 0, dur: dur * 0.8 });
	};

	/** The abducted cow: it drifts slowly across the sky, tumbling, then is gone (a click makes it scoot like a saucer). */
	const spawnCow = (f: Frame) => {
		const unit = Math.min(w, h) / 800;
		const side = Math.random() < 0.5 ? -1 : 1;
		const y0 = rnd(0.16, 0.7) * h;
		const y1 = y0 + rnd(-0.2, 0.2) * h;
		const p0 = unproject(side < 0 ? -0.07 * w : 1.07 * w, y0);
		const p1 = unproject(side < 0 ? 1.07 * w : -0.07 * w, y1);
		if (p0[2] < 0.05 || p1[2] < 0.05) return;
		const dd = dot(p0, p1);
		const d = norm([p1[0] - p0[0] * dd, p1[1] - p0[1] * dd, p1[2] - p0[2] * dd]);
		const total = Math.acos(Math.max(-1, Math.min(1, dd)));
		const dur = rnd(18, 28);
		saucers.push({ kind: 4, tint: 0, p0, d, rate: total / dur, age: 0, life: dur + 0.5, s0: rnd(26, 38) * unit, grow: 0, phase: Math.random() * 6.28, state: 0, st: 0, dist: 0, dx: 0, dy: 0, sx: 0, sy: 0, r: 0, vx: 0, shown: false });
	};

	/**
	 * The finale (27 Nov 2026), after five quick clicks (within 2.5 s, then a rest of 15 s): with the saucers off, a meteor storm, the
	 * Geminids' peak in miniature: about 48 bright meteors streaming from the radiant over about 3 s, with their radio pings, a swell
	 * of rushing air and a glow round the radiant. With the saucers on, a visit: the Graphite Mothership glides across the middle
	 * with the other designs in loose formation round it, and the cow tumbling after.
	 */
	const startStorm = (f: Frame) => {
		const N = 48;
		stormT = f.t;
		for (let i = 0; i < N; i++) stormQueue.push({ at: f.t + 0.15 + Math.pow(i / (N - 1), 0.9) * 3 + rnd(-0.05, 0.05), mag: rnd(-2.6, 1.2) });
		f.fx({ kind: 'storm', pan: 0, size: 1, delay: 0 });
	};
	const runStorm = (f: Frame) => {
		if (!stormQueue.length) return;
		stormQueue = stormQueue.filter((q) => {
			if (f.t < q.at) return true;
			spawn(f, true, true, q.mag);
			return false;
		});
	};
	/** The glow of the storm: a soft pale wash over the sky, strongest round the radiant, rising for 0.8 s, holding, then fading. */
	const stormWash = (ctx: CanvasRenderingContext2D, f: Frame) => {
		if (stormT < 0) return;
		const u = f.t - stormT;
		if (u > 5.2) {
			stormT = -1;
			return;
		}
		const k = u < 0.8 ? u / 0.8 : u < 3.4 ? 1 : 1 - (u - 3.4) / 1.8;
		const colourful = f.palette.tip !== '#ffffff';
		const rgb = colourful ? '190, 215, 255' : '255, 255, 255';
		ctx.save();
		ctx.fillStyle = `rgba(${rgb}, ${0.04 * k})`;
		ctx.fillRect(0, 0, w, h);
		if (project(radiant)) {
			const R = 0.6 * Math.min(w, h);
			const g = ctx.createRadialGradient(out[0], out[1], 0, out[0], out[1], R);
			g.addColorStop(0, `rgba(${rgb}, ${0.2 * k})`);
			g.addColorStop(1, `rgba(${rgb}, 0)`);
			ctx.fillStyle = g;
			ctx.fillRect(0, 0, w, h);
		}
		ctx.restore();
	};
	// ---- the visit's extras (27 Nov 2026): neon space dust, laser bolts, and the aliens talking ----
	// Dust: specks fixed in the sky (so they stay where they were dropped and follow a dragged sky) that glow, drift a little, and fade.
	interface Dust {
		p: V3;
		age: number;
		life: number;
		kind: number;
		sz: number;
		seed: number;
	}
	let dust: Dust[] = [];
	// A bolt flies on the screen at a fixed speed. A hit one carries on from the saucer at a random new angle, a missed one goes on straight.
	interface Bolt {
		x: number;
		y: number;
		dx: number;
		dy: number;
		v: number;
		age: number;
		life: number;
		kind: number; // the shooter's design (its colour)
		tgt: Saucer | null; // the saucer it is aimed to hit (null once deflected, or when it is a miss)
		flash: number; // seconds left of the flash of a hit (drawn at fx, fy)
		fx: number;
		fy: number;
	}
	let bolts: Bolt[] = [];
	let visitQ: { at: number; what: 'shot' | 'say'; voice: number }[] = []; // what is still to happen in the visit
	let visitT = -1;
	let dustAcc = 0;
	const addDust = (x: number, y: number, kind: number, n: number, spread: number) => {
		for (let i = 0; i < n; i++) {
			if (dust.length > 700) dust.shift();
			const a = Math.random() * 6.28;
			const rr = Math.random() * spread;
			const p = unproject(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
			if (p[2] < 0.05) continue;
			dust.push({ p, age: 0, life: rnd(1.8, 3.2), kind, sz: rnd(0.8, 2.2), seed: Math.random() * 6.28 });
		}
	};
	const fleetShown = () => saucers.filter((s) => s.fleet && s.shown && s.state === 0 && s.kind !== 4 && s.sx > 0 && s.sx < w && s.sy > 0 && s.sy < h);
	const panOf = (s: Saucer) => Math.max(-1, Math.min(1, (s.sx / w - 0.5) * 1.8));
	const fireBolt = (f: Frame) => {
		const crew = fleetShown();
		if (crew.length < 2) return;
		const a = crew[Math.floor(Math.random() * crew.length)];
		let b = a;
		while (b === a) b = crew[Math.floor(Math.random() * crew.length)];
		const unit = Math.min(w, h) / 800;
		const v = 900 * unit + 300;
		const hit = Math.random() < 0.5;
		// aim where the target will be when the bolt arrives
		const dist0 = Math.hypot(b.sx - a.sx, b.sy - a.sy);
		const T = dist0 / v;
		let tx = b.sx + b.vx * T;
		let ty = b.sy;
		if (!hit) {
			// a miss passes well clear of it, to one side
			const side = Math.random() < 0.5 ? -1 : 1;
			const ux = (ty - a.sy) / (dist0 || 1);
			const uy = -(tx - a.sx) / (dist0 || 1);
			tx += ux * side * b.r * rnd(1.8, 2.8);
			ty += uy * side * b.r * rnd(1.8, 2.8);
		}
		const L = Math.hypot(tx - a.sx, ty - a.sy) || 1;
		const dx = (tx - a.sx) / L;
		const dy = (ty - a.sy) / L;
		bolts.push({ x: a.sx + dx * a.r * 0.8, y: a.sy + dy * a.r * 0.8, dx, dy, v, age: 0, life: hit ? T * 1.8 + 0.2 : Math.max(w, h) / v + 0.3, kind: a.kind, tgt: hit ? b : null, flash: 0, fx: 0, fy: 0 });
		f.fx({ kind: 'laser', pan: panOf(a), size: 1, delay: 0 });
	};
	const startVisit = (f: Frame, dur: number) => {
		visitT = f.t;
		visitQ = [];
		// four to six shots, spread over the middle of the crossing
		const shots = 4 + Math.floor(Math.random() * 3);
		for (let i = 0; i < shots; i++) visitQ.push({ at: f.t + dur * (0.14 + (0.72 * (i + Math.random() * 0.6)) / shots), what: 'shot', voice: 0 });
		// two or three short exchanges of chirps between different designs, with long quiet between (not a constant chatter)
		const talks = 2 + Math.floor(Math.random() * 2);
		for (let i = 0; i < talks; i++) {
			let at = f.t + dur * (0.1 + (0.7 * (i + Math.random() * 0.5)) / talks);
			let last = -1;
			const lines = 2 + Math.floor(Math.random() * 2);
			for (let j = 0; j < lines; j++) {
				let voice = Math.floor(Math.random() * 6);
				while (voice === last) voice = Math.floor(Math.random() * 5);
				last = voice;
				visitQ.push({ at, what: 'say', voice });
				at += rnd(0.45, 0.9);
			}
		}
	};
	const updateVisit = (f: Frame) => {
		const dt = Math.min(f.dt, 0.1);
		// the dust: each flying member of the visit sheds specks
		const unit = Math.min(w, h) / 800;
		for (const s of saucers) {
			if (!s.fleet || !s.shown || s.state !== 0 || s.kind === 4) continue; // (the cow sheds no dust: it has its own glow)
			const n = (dt * 38) + (s.kind === 3 ? dt * 20 : 0);
			dustAcc += n;
			const k = Math.floor(dustAcc);
			dustAcc -= k;
			if (k > 0) addDust(s.sx - Math.sign(s.vx || 1) * s.r * 0.6, s.sy + s.r * 0.15, s.kind, k, s.r * 0.35 + 2 * unit);
		}
		for (const d of dust) d.age += dt;
		dust = dust.filter((d) => d.age < d.life);
		// what is due in the visit
		if (visitQ.length) {
			visitQ = visitQ.filter((q) => {
				if (f.t < q.at) return true;
				if (q.what === 'shot') fireBolt(f);
				else {
					const s = saucers.find((z) => z.fleet && z.kind === q.voice && z.shown);
					if (s) f.fx({ kind: 'chirp', pan: panOf(s), size: q.voice, delay: 0 });
				}
				return false;
			});
		}
		// the bolts
		for (const b of bolts) {
			b.age += dt;
			b.x += b.dx * b.v * dt;
			b.y += b.dy * b.v * dt;
			if (b.flash > 0) b.flash -= dt;
			const t = b.tgt;
			if (t && t.shown && Math.hypot(b.x - t.sx, b.y - t.sy) < t.r * 0.85) {
				// a hit: a flash, a shake, a burst of dust, a ruckus, and the bolt glances off at a random angle
				b.fx = b.x;
				b.fy = b.y;
				b.flash = 0.35;
				t.hitT = f.t;
				addDust(b.x, b.y, t.kind, 18, t.r * 0.5);
				f.fx({ kind: 'clash', pan: panOf(t), size: 1, delay: 0 });
				const turn = (Math.random() < 0.5 ? -1 : 1) * rnd(0.8, 2.4);
				const c = Math.cos(turn);
				const sn = Math.sin(turn);
				const ndx = b.dx * c - b.dy * sn;
				b.dy = b.dx * sn + b.dy * c;
				b.dx = ndx;
				b.tgt = null;
				b.age = 0;
				b.life = 0.8;
			}
		}
		bolts = bolts.filter((b) => b.age < b.life || b.flash > 0);
	};
	const drawDust = (ctx: CanvasRenderingContext2D, f: Frame) => {
		if (!dust.length) return;
		const colourful = f.palette.tip !== '#ffffff';
		ctx.save();
		ctx.globalCompositeOperation = 'lighter';
		for (const d of dust) {
			if (!project(d.p)) continue;
			const u = d.age / d.life;
			const tw = 0.65 + 0.35 * Math.sin(d.age * 9 + d.seed);
			const a = Math.pow(1 - u, 1.6) * tw;
			const x = out[0] + Math.cos(d.seed) * u * 7;
			const y = out[1] + u * 9 + Math.sin(d.seed) * u * 4;
			const col = saucerAccent(d.kind, colourful);
			ctx.globalAlpha = a * 0.22;
			ctx.fillStyle = col;
			ctx.beginPath();
			ctx.arc(x, y, d.sz * 3.2, 0, 6.2832);
			ctx.fill();
			ctx.globalAlpha = a * 0.9;
			ctx.fillStyle = col;
			ctx.beginPath();
			ctx.arc(x, y, d.sz, 0, 6.2832);
			ctx.fill();
			ctx.globalAlpha = a;
			ctx.fillStyle = '#ffffff';
			ctx.beginPath();
			ctx.arc(x, y, d.sz * 0.4, 0, 6.2832);
			ctx.fill();
		}
		ctx.restore();
	};
	const drawBolts = (ctx: CanvasRenderingContext2D, f: Frame) => {
		if (!bolts.length) return;
		const colourful = f.palette.tip !== '#ffffff';
		const unit = Math.min(w, h) / 800;
		ctx.save();
		ctx.globalCompositeOperation = 'lighter';
		ctx.lineCap = 'round';
		for (const b of bolts) {
			const col = saucerAccent(b.kind, colourful);
			if (b.flash > 0) {
				const k = b.flash / 0.35;
				ctx.globalAlpha = k;
				const g = ctx.createRadialGradient(b.fx, b.fy, 0, b.fx, b.fy, 34 * unit * (1.6 - k * 0.6));
				g.addColorStop(0, '#ffffff');
				g.addColorStop(0.35, col);
				g.addColorStop(1, col + '00');
				ctx.fillStyle = g;
				ctx.beginPath();
				ctx.arc(b.fx, b.fy, 34 * unit * 1.6, 0, 6.2832);
				ctx.fill();
			}
			if (b.age >= b.life) continue;
			const fade = b.tgt === null && b.life < 1 ? 1 - b.age / b.life : 1; // a deflected bolt fades out
			const len = 70 * unit + 20;
			const tx = b.x - b.dx * len;
			const ty = b.y - b.dy * len;
			const g = ctx.createLinearGradient(tx, ty, b.x, b.y);
			g.addColorStop(0, col + '00');
			g.addColorStop(1, col);
			ctx.globalAlpha = 0.35 * fade;
			ctx.strokeStyle = g;
			ctx.lineWidth = 8 * unit + 3;
			ctx.beginPath();
			ctx.moveTo(tx, ty);
			ctx.lineTo(b.x, b.y);
			ctx.stroke();
			ctx.globalAlpha = fade;
			ctx.lineWidth = 2.4 * unit + 1;
			ctx.beginPath();
			ctx.moveTo(tx, ty);
			ctx.lineTo(b.x, b.y);
			ctx.stroke();
			ctx.fillStyle = '#ffffff';
			ctx.beginPath();
			ctx.arc(b.x, b.y, 2.4 * unit + 1, 0, 6.2832);
			ctx.fill();
		}
		ctx.restore();
	};
	const spawnFleet = (f: Frame) => {
		const unit = Math.min(w, h) / 800;
		const side = Math.random() < 0.5 ? -1 : 1;
		const dur = rnd(11, 14);
		// the mothership leads in the middle; the others follow in a loose V; the cow tumbles at the back
		const crew = [
			{ kind: 3, dx: 0, dy: 0, size: 26 },
			{ kind: 0, dx: -0.13, dy: -0.15, size: 22 },
			{ kind: 1, dx: -0.13, dy: 0.17, size: 22 },
			{ kind: 2, dx: -0.27, dy: -0.27, size: 20 },
			{ kind: 5, dx: -0.27, dy: 0.29, size: 20 },
			{ kind: 4, dx: -0.42, dy: 0.02, size: 32 },
		];
		for (const m of crew) {
			const y0 = (0.38 + m.dy) * h;
			const x0 = side < 0 ? (-0.08 + m.dx) * w : (1.08 - m.dx) * w;
			const x1 = side < 0 ? (1.08 + m.dx) * w : (-0.08 - m.dx) * w;
			const p0 = unproject(x0, y0);
			const p1 = unproject(x1, y0 + rnd(-0.03, 0.03) * h);
			if (p0[2] < 0.05 || p1[2] < 0.05) continue;
			const dd = dot(p0, p1);
			const d = norm([p1[0] - p0[0] * dd, p1[1] - p0[1] * dd, p1[2] - p0[2] * dd]);
			const total = Math.acos(Math.max(-1, Math.min(1, dd)));
			const size = m.size * unit * (m.kind === 4 ? 1 : SAUCER_SIZE[m.kind]);
			saucers.push({ kind: m.kind, tint: 0, p0, d, rate: total / dur, age: 0, life: dur + 0.5, s0: size, grow: 0, phase: Math.random() * 6.28, state: 0, st: 0, dist: 0, dx: 0, dy: 0, sx: 0, sy: 0, r: 0, vx: 0, shown: false, grace: dur, fleet: true });
		}
		f.fx({ kind: 'saucer', pan: side < 0 ? -0.5 : 0.5, size: 1, delay: 0, dur: dur * 0.8 });
		startVisit(f, dur);
	};

	/** Moves the saucers on a step, starts a new one now and then, and works out where each is on the screen. */
	const updateSaucers = (f: Frame) => {
		if (!saucersOn && !saucers.length) return;
		const dt = Math.min(f.dt, 0.1);
		if (saucersOn) {
			saucerIn -= dt;
			if (saucerIn <= 0) {
				if (saucers.length < 3) spawnSaucer(f);
				saucerIn = rnd(4, 11);
			}
			cowIn -= dt;
			if (cowIn <= 0) {
				if (!saucers.some((q) => q.kind === 4) && saucers.length < 4) spawnCow(f);
				cowIn = rnd(50, 110);
			}
		}
		for (const s of saucers) {
			s.age += dt;
			if (s.state === 0) {
				if (s.age > s.life) {
					scoot(s, f); // an approaching one decides to leave when it has come close enough
				}
			} else if (s.state === 1) {
				s.st += dt;
				if (s.st > (s.kind === 3 ? 0.45 : 0.16)) {
					s.state = 2;
					s.st = 0;
				}
			} else {
				s.st += dt;
				const v = s.kind === 5 && DOLLY_SHIMMY ? SHIMMY_SPEED * Math.min(1, s.st / 0.6) ** 1.2 + 250 : (s.kind === 3 ? 3000 : 4600) * Math.min(1, s.st / (s.kind === 3 ? 0.5 : 0.24)) ** 1.5 + 300;
				s.dist += v * dt;
			}
			const ang = s.rate * s.age;
			const p = gc(s.p0, s.d, ang);
			const size = s.s0 * Math.exp(s.grow * Math.min(s.age, s.life));
			if (p[2] < 0.02 || !project(p)) {
				s.shown = false;
				continue;
			}
			const wob = Math.sin(s.age * 2.1 + s.phase) * size * 0.14;
			const nx = out[0] + Math.sin(s.age * 1.3 + s.phase * 2) * size * 0.1;
			// the visit rides a very gentle wave (about 1.4 % of the height, one swell in about 6 s), all together; the cow, being led, a little behind
			const swell = s.fleet && s.state === 0 ? Math.sin(f.t * 1.05 - (s.kind === 4 ? 0.7 : 0)) * h * 0.014 : 0;
			const ny = out[1] + wob + swell;
			if (s.shown) s.vx += ((nx - s.sx) / Math.max(dt, 0.001) - s.vx) * 0.1;
			s.sx = nx;
			s.sy = ny;
			s.r = size;
			s.shown = true;
		}
		// the ones that have left (scooted off, or crossed the sky and gone) are removed
		const m = 0.2 * Math.max(w, h);
		saucers = saucers.filter((s) => {
			if (s.state === 2) return s.kind === 4 ? s.st < 2.4 : s.dist < 1.6 * Math.max(w, h) && s.st < (s.kind === 3 ? 2.4 : s.kind === 5 && DOLLY_SHIMMY ? 3 : 1.5);
			if (s.age < (s.grace ?? 1.5)) return true;
			if (s.age > s.life + 1) return false;
			return !s.shown ? s.age < 2.5 : s.sx > -m && s.sx < w + m && s.sy > -m && s.sy < h + m;
		});
	};

	/** The saucer decides to scoot (it was clicked, or it has had enough): it winds back a little, then shoots off. */
	const scoot = (s: Saucer, f: Frame) => {
		if (s.state !== 0) return;
		s.state = 1;
		s.st = 0;
		// a crossing one carries on the way it was going; one that came toward you shoots off to one side and up
		let a = s.vx !== 0 ? Math.atan2(-0.15, Math.sign(s.vx)) : -0.7 + (s.phase > 3.14 ? 0 : Math.PI + 1.4);
		if (s.grow > 0) a = s.phase > 3.14 ? -0.6 : Math.PI + 0.6;
		s.dx = Math.cos(a);
		s.dy = Math.sin(a);
		if (s.kind === 3) {
			// the Graphite Mothership does not go off at a tangent: it rumbles, then climbs straight up on a stream of exhaust gas
			s.dx = 0;
			s.dy = -1;
		}
		if (s.kind === 4) {
			// the cow has no wind-up: it starts to spin at once and drops away into the distance
			s.state = 2;
			s.st = 0;
		}
		f.fx({ kind: 'scoot', pan: Math.max(-1, Math.min(1, (s.sx / w - 0.5) * 1.8)), size: Math.min(1, s.r / (90 * (Math.min(w, h) / 800))), delay: 0 });
	};

	/**
	 * The stream of exhaust gas under the Graphite Mothership as it climbs (27 Nov 2026): from the lip of its tube, straight down. A hot
	 * core (cyan-white, tapering), puffs of gas that grow, turn grey and fade farther down and sway a little, and a few orange sparks.
	 */
	const drawExhaust = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, strength: number, len: number, t: number, seed: number, colourful: boolean) => {
		if (strength <= 0.01 || len <= 1) return;
		const nx = x;
		const ny = y + 0.55 * r;
		ctx.save();
		ctx.globalCompositeOperation = 'lighter';
		const hot = colourful ? '190, 245, 255' : '255, 255, 255';
		const gc2 = ctx.createLinearGradient(nx, ny, nx, ny + len);
		gc2.addColorStop(0, `rgba(${hot}, ${0.9 * strength})`);
		gc2.addColorStop(0.35, `rgba(${hot}, ${0.35 * strength})`);
		gc2.addColorStop(1, `rgba(${hot}, 0)`);
		ctx.fillStyle = gc2;
		ctx.beginPath();
		ctx.moveTo(nx - r * 0.3, ny);
		ctx.lineTo(nx + r * 0.3, ny);
		ctx.lineTo(nx + r * 0.08, ny + len);
		ctx.lineTo(nx - r * 0.08, ny + len);
		ctx.closePath();
		ctx.fill();
		const n = 18;
		for (let i = 0; i < n; i++) {
			const f = (i + 0.5) / n;
			const px = nx + Math.sin(seed * 7 + i * 2.3 + t * 9) * r * 0.1 * (0.3 + f);
			const py = ny + f * len;
			const rad = r * (0.1 + 0.42 * f);
			const a = strength * 0.34 * Math.pow(1 - f, 1.5);
			const col = colourful ? (f < 0.35 ? '210, 245, 255' : f < 0.7 ? '190, 205, 215' : '170, 170, 180') : '235, 235, 235';
			const g = ctx.createRadialGradient(px, py, 0, px, py, rad);
			g.addColorStop(0, `rgba(${col}, ${a})`);
			g.addColorStop(1, `rgba(${col}, 0)`);
			ctx.fillStyle = g;
			ctx.beginPath();
			ctx.arc(px, py, rad, 0, Math.PI * 2);
			ctx.fill();
		}
		ctx.fillStyle = colourful ? 'rgb(255, 176, 80)' : 'rgb(255, 255, 255)';
		for (let i = 0; i < 7; i++) {
			const f = (i * 0.137 + seed * 0.31 + t * 1.3) % 1;
			ctx.globalAlpha = Math.min(1, (1 - f) * strength * 1.4);
			ctx.beginPath();
			ctx.arc(nx + Math.sin(seed * 3 + i * 5.1) * r * 0.2 * (0.3 + f), ny + f * len, Math.max(0.8, r * 0.022), 0, Math.PI * 2);
			ctx.fill();
		}
		ctx.restore();
	};

	/** Draws the saucers on the overlay (over the sky, under nothing). */
	const drawSaucers = (ctx: CanvasRenderingContext2D, f: Frame) => {
		if (!saucers.length) return;
		const colourful = f.palette.tip !== '#ffffff';
		const order = saucers.filter((s) => s.shown).sort((a, b) => a.r - b.r); // the small (far) ones first
		for (const s of order) {
			ctx.save();
			let x = s.sx;
			let y = s.sy;
			const r = s.r;
			let sxk = 1;
			let syk = 1;
			let rot = 0;
			let tilt = 0; // Dolly's shimmy tips her
			let alpha = Math.min(1, s.age / 0.7);
			if (s.kind === 4 && s.state === 2) {
				// the cow, clicked: it spins faster and faster and drops away into the distance, smaller and smaller until it is a dot
				const k = Math.min(1, s.st / 2.2);
				const sc = Math.max(0.012, Math.pow(1 - k, 2.4));
				const rr = s.r * sc;
				const dir = s.phase > 3.14 ? 1 : -1;
				ctx.globalAlpha = alpha * (k > 0.85 ? 1 - ((k - 0.85) / 0.15) * 0.8 : 1);
				ctx.translate(s.sx + s.vx * s.st * 0.25, s.sy);
				if (rr > 2.4) {
					ctx.rotate(s.phase + s.age * dir * (0.3 + 0.15 * Math.sin(s.phase * 3)) + dir * 14 * s.st * s.st);
					ctx.scale(rr, rr);
					drawCow(ctx, colourful);
				} else {
					ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
					ctx.beginPath();
					ctx.arc(0, 0, Math.max(0.8, rr * 1.4), 0, Math.PI * 2);
					ctx.fill();
				}
				ctx.restore();
				continue;
			}
			if (s.state === 1) {
				// the wind-up: it squashes and pulls back a little
				const wu = s.kind === 3 ? 0.45 : 0.16;
				const k = Math.min(1, s.st / wu);
				x -= s.dx * r * 0.45 * k;
				y -= s.dy * r * 0.45 * k;
				sxk = 1 - 0.12 * k;
				syk = 1 + 0.18 * k;
				if (s.kind === 3) {
					x += Math.sin(s.st * 90) * r * 0.012 * k; // the rumble
					drawExhaust(ctx, x, y, r, 0.4 * k, r * 1.1 * k, s.age, s.phase, colourful);
				}
			} else if (s.state === 2) {
				x += s.dx * (s.dist - r * 0.45);
				y += s.dy * (s.dist - r * 0.45);
					const shimmy = s.kind === 5 && DOLLY_SHIMMY;
					if (shimmy) {
						// the weave across her line of flight, and the tip that goes with it
						const wv = Math.sin(s.st * SHIMMY_RATE);
						x += -s.dy * wv * r * SHIMMY_SWAY;
						y += s.dx * wv * r * SHIMMY_SWAY;
						tilt = Math.sin(s.st * SHIMMY_RATE + 0.9) * SHIMMY_TILT;
					}
				const stretch = Math.min(0.9, s.dist / (3 * Math.max(r, 20)));
				if (s.kind === 3) drawExhaust(ctx, x, y, r, Math.max(0, 1 - s.st / 1.8), r * (1.5 + 4.5 * Math.min(1, s.st / 0.8)), s.age, s.phase, colourful);
				// a few streaks behind it (not the mothership: it has the exhaust)
				ctx.globalAlpha = 0.85 * Math.max(0, 1 - s.st / 0.9);
				ctx.strokeStyle = saucerAccent(s.kind, colourful);
				ctx.lineCap = 'round';
				for (let i = -1; i <= 1 && s.kind !== 3 && !shimmy; i++) {
					ctx.lineWidth = Math.max(1, r * 0.03);
					const off = i * r * 0.28;
					const bx = x - s.dx * r * 0.7 - s.dy * off;
					const by = y - s.dy * r * 0.7 + s.dx * off;
					const len = r * (1.2 + 3 * stretch);
					ctx.beginPath();
					ctx.moveTo(bx, by);
					const gr = ctx.createLinearGradient(bx, by, bx - s.dx * len, by - s.dy * len);
					gr.addColorStop(0, saucerAccent(s.kind, colourful));
					gr.addColorStop(1, saucerAccent(s.kind, colourful) + "00");
					ctx.strokeStyle = gr;
					ctx.lineTo(bx - s.dx * len, by - s.dy * len);
					ctx.stroke();
				}
				rot = Math.atan2(s.dy, s.dx);
				sxk = shimmy ? 1 + SHIMMY_JELLY * Math.sin(s.st * SHIMMY_RATE * 2) : 1 + stretch * 0.9;
				syk = shimmy ? 1 - SHIMMY_JELLY * Math.sin(s.st * SHIMMY_RATE * 2) : 1 - stretch * 0.3;
			} else {
				rot = Math.max(-0.3, Math.min(0.3, s.vx / 1500)); // it leans into its flight
			}
			if (s.kind === 4 && s.fleet && s.state === 0) {
					// the mesmerized cow: a slow pulsing, colour-cycling halo, as if under a spell and following the formation
					const colourful = f.palette.tip !== '#ffffff';
					ctx.save();
					ctx.globalCompositeOperation = 'lighter';
					for (let i = 0; i < 3; i++) {
						const hue = (f.t * 70 + i * 110) % 360;
						const pulse = 0.5 + 0.5 * Math.sin(f.t * 2.2 - i * 1.3);
						const rr = r * (1.5 + 0.5 * i + 0.25 * pulse);
						const gx = x + Math.cos(f.t * 1.1 + i * 2.1) * r * 0.18;
						const gy = y + Math.sin(f.t * 1.4 + i * 2.1) * r * 0.18;
						const col = colourful ? 'hsla(' + hue + ', 100%, 62%, ' : 'rgba(255, 255, 255, ';
						const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, rr);
						g.addColorStop(0, col + (0.3 + 0.12 * pulse) * alpha + ')');
						g.addColorStop(0.55, col + 0.12 * alpha + ')');
						g.addColorStop(1, col + '0)');
						ctx.fillStyle = g;
						ctx.beginPath();
						ctx.arc(gx, gy, rr, 0, 6.2832);
						ctx.fill();
					}
					ctx.restore();
				}
				if (s.hitT !== undefined && f.t - s.hitT < 0.5) {
					const hk = 1 - (f.t - s.hitT) / 0.5;
					x += Math.sin((f.t - s.hitT) * 70) * r * 0.1 * hk;
					y += Math.cos((f.t - s.hitT) * 55) * r * 0.06 * hk;
				}
				ctx.globalAlpha = alpha;
				ctx.translate(x, y);
			if (s.state === 2) {
				ctx.rotate(rot);
				ctx.scale(sxk, syk);
				ctx.rotate(-rot);
			} else {
				ctx.rotate(rot);
				ctx.scale(sxk, syk);
			}
			ctx.rotate(tilt);
			ctx.scale(r, r);
			if (s.kind === 4) {
				// the cow tumbles slowly, one way or the other
				ctx.rotate(s.phase + s.age * (s.phase > 3.14 ? 1 : -1) * (0.3 + 0.15 * Math.sin(s.phase * 3)));
				drawCow(ctx, colourful);
			} else drawSaucer(ctx, s.kind, s.age, s.phase, colourful, Math.min(1, s.r / 40));
			ctx.restore();
		}
	};

	// ---- drawing ----
	const frame = (f: Frame) => {
		const { ctx, palette } = f;
		const colourful = palette.tip !== '#ffffff';
		if (!started) {
			started = true;
			// start with the radiant rising in the east, so the shower is on show; a little different every visit
			theta0 = RADIANT_RA + rnd(-1.2, -0.4);
		}
		// the gaze: it glides on after a drag and settles; the sky keeps turning on its own
		if (!dragged) {
			az += vAz * f.dt;
			alt += vAlt * f.dt;
			const k = Math.exp(-f.dt / 0.8);
			vAz *= k;
			vAlt *= k;
		}
		dragged = false;
		fov += (fovTarget - fov) * (1 - Math.exp(-f.dt * 5));
		alt = Math.max(minAlt(), Math.min(85 * DEG, alt));
		setCamera();
		updateSaucers(f);
		updateVisit(f);
		runStorm(f);

		// the sky turns on its own clock, which stops while the telescope is on (22 Nov 2026: the sky is frozen so that a star can be locked onto)
		skyRate += ((lensZoom > 1 ? 0 : 1) - skyRate) * (1 - Math.exp(-f.dt * 3));
		skyClock += f.dt * skyRate;
		const theta = lst(skyClock);
		const cosT = Math.cos(theta);
		const sinT = Math.sin(theta);
		radiant = toHorizon(Math.cos(RADIANT_RA), Math.sin(RADIANT_RA), Math.cos(RADIANT_DEC), Math.sin(RADIANT_DEC), cosT, sinT);

		ctx.globalCompositeOperation = 'source-over';
		ctx.fillStyle = palette.bg;
		ctx.fillRect(0, 0, w, h);
		ctx.globalCompositeOperation = 'lighter';


		// 1. the stars
		const unit = Math.min(w, h) / 800;
		catVis.fill(0);
		lastTheta = theta;
		lensSegs = [];
		if (lensZoom > 1) {
			if (scrOk.length !== nStars) {
				scrX = new Float32Array(nStars);
				scrY = new Float32Array(nStars);
				scrA = new Float32Array(nStars);
				scrD = new Float32Array(nStars);
				scrOk = new Uint8Array(nStars);
			}
			scrOk.fill(0);
		}
		for (let i = 0; i < nStars; i++) {
			const p = toHorizon(sCosRa[i], sSinRa[i], sCosDec[i], sSinDec[i], cosT, sinT);
			if (p[2] < 0.02) continue; // below the horizon
			if (!project(p)) continue;
			const x = out[0];
			const y = out[1];
			if (i < nCat) {
				catX[i] = x;
				catY[i] = y;
				catVis[i] = 1;
			}
			if (x < -10 || x > w + 10 || y < -10 || y > h + 10) continue;
			const m = sMag[i];
			// twinkle (stronger near the horizon), and dimming near the horizon where the air is thick
			const near = 1 - Math.min(1, p[2] * 3.2);
			const tw = 1 - (0.1 + 0.3 * near) * (0.5 + 0.5 * Math.sin(f.t * (2.2 + sPhase[i]) + sPhase[i] * 9));
			const a = Math.max(0.2, Math.min(1, 1.15 - 0.15 * (m + 1.5))) * tw * Math.min(1, p[2] * 4.5);
			const d = (1.7 + Math.max(0, 5.6 - m) * 0.6) * unit * 2.3;
				ctx.globalAlpha = a;
				ctx.drawImage(sprite(colourful || m < 3 ? sTint[i] : '255, 255, 255'), x - d / 2, y - d / 2, d, d);
				if (lensZoom > 1) {
					scrX[i] = x;
					scrY[i] = y;
					scrA[i] = a;
					scrD[i] = d;
					scrOk[i] = 1;
				}
			}

		// 1.5 the deep-sky objects as the naked eye sees them: a faint smudge, and the members bright enough to be seen (the
		// Pleiades' seven sisters); each is a place the pointer can find and name
		for (let k = 0; k < DS.length; k++) {
			const d = DS[k];
			const pc = toHorizon(d.cr, d.sr, d.cd, d.sd, cosT, sinT);
			if (pc[2] < 0.02) continue;
			const at = glowObj(ctx, k, 1, 0.7 * Math.min(1, pc[2] * 4.5), colourful ? d.o.tint : '255, 255, 255', cosT, sinT);
			if (!at) continue;
			catX[deepBase + k] = at[0];
			catY[deepBase + k] = at[1];
			catVis[deepBase + k] = 1;
			for (let i = 0; i < d.bright.length; i += 3) {
				const p = toHorizon(Math.cos(d.bright[i] * DEG), Math.sin(d.bright[i] * DEG), Math.cos(d.bright[i + 1] * DEG), Math.sin(d.bright[i + 1] * DEG), cosT, sinT);
				if (p[2] < 0.02 || !project(p)) continue;
				const m = d.bright[i + 2];
				const sd = (1.7 + Math.max(0, 5.6 - m) * 0.6) * unit * 2.3;
				ctx.globalAlpha = Math.max(0.3, Math.min(1, 1.15 - 0.15 * (m + 1.5))) * Math.min(1, p[2] * 4.5);
				ctx.drawImage(sprite(colourful ? '210, 226, 255' : '255, 255, 255'), out[0] - sd / 2, out[1] - sd / 2, sd, sd);
			}
		}
		ctx.globalAlpha = 1;

		// 1a. the radio sky. The pointer (or, if it is idle, the middle of the view) acts as the antenna. The galactic glow is
		// stronger toward the plane of the Milky Way and the galactic centre; the two bright radio sources swell the hiss when the
		// antenna points at them; the pulsar ticks. The radio sources are placed so that they can be named when found.
		const pointing = f.pointerIn ? unproject(f.px, f.py) : camV;
		const eq = (ra: number, dec: number): V3 => toHorizon(Math.cos(ra * DEG), Math.sin(ra * DEG), Math.cos(dec * DEG), Math.sin(dec * DEG), cosT, sinT);
		const angle = (a: V3, b: V3) => Math.acos(Math.max(-1, Math.min(1, dot(a, b)))) / DEG;
		let swell = 0;
		let pulse = 0;
		RADIO.forEach((r, k) => {
			const v = eq(r.ra, r.dec);
			if (v[2] > 0.02 && project(v)) {
				catX[nCat + k] = out[0];
				catY[nCat + k] = out[1];
				catVis[nCat + k] = 1;
			}
			if (v[2] > 0) {
				const ang = angle(pointing, v);
				const s = Math.exp(-(ang / 4) * (ang / 4)); // an antenna beam a few degrees wide
				if (r.kind === 'swell') swell = Math.max(swell, s);
				else pulse = Math.max(pulse, s);
			}
		});
		const galLat = Math.asin(Math.max(-1, Math.min(1, dot(pointing, eq(GAL_POLE.ra, GAL_POLE.dec))))) / DEG;
		const galCentre = angle(pointing, eq(GAL_CENTRE.ra, GAL_CENTRE.dec));
		const hiss = Math.min(1, (0.25 + 0.75 * Math.exp(-(galLat / 13) * (galLat / 13))) * (0.7 + 0.3 * Math.exp(-(galCentre / 60) * (galCentre / 60))));
		if (f.t >= nextRadio) {
			nextRadio = f.t + 0.12;
			f.fx({ kind: 'radio', pan: 0, size: 0, delay: 0, radio: { hiss, swell } });
		}
		if (pulse > 0.1) {
			if (f.t >= nextTick) {
				f.fx({ kind: 'tick', pan: 0, size: pulse, delay: 0 });
				nextTick = f.t + PULSAR_PERIOD;
			}
		} else if (f.t > nextTick) nextTick = f.t + 0.2;

		// 1b. the named star the pointer is near (if it has moved lately), or one that was just tapped. Its label fades in,
		// and so does the stick figure of its constellation.
		const reach = HOVER_RADIUS * Math.max(0.8, unit);
		let best = -1;
		let bestD = reach;
		if (f.pointerIn) {
			for (let i = 0; i < nItems; i++) {
				if (!catVis[i]) continue;
				const dd = Math.hypot(catX[i] - f.px, catY[i] - f.py);
				if (dd < bestD) {
					bestD = dd;
					best = i;
				}
			}
			// stay on the star a little longer once there, so the label does not flicker at the edge of its reach
			if (best < 0 && hoverStar >= 0 && catVis[hoverStar] && Math.hypot(catX[hoverStar] - f.px, catY[hoverStar] - f.py) < reach * 1.5) best = hoverStar;
		}
		if (best < 0 && pinStar >= 0 && f.t < pinUntil && catVis[pinStar]) best = pinStar;
		if (best >= 0 && best !== hoverStar) {
			hoverStar = best;
			hoverAmt *= 0.3;
		}
		hoverAmt += ((best >= 0 ? 1 : 0) - hoverAmt) * (1 - Math.exp(-f.dt * 5));
		if (best < 0 && hoverAmt < 0.02) hoverStar = -1;
		const figureRgb = colourful ? hexRgb(palette.tip2 ?? palette.tip) : '255, 255, 255';
		ctx.lineWidth = 1;
		for (const key of Object.keys(CONSTELLATIONS)) {
			const target = best >= 0 && hoverStar < nCat && CATALOGUE[hoverStar].con === key ? 1 : 0;
			const cur = conAmt[key] ?? 0;
			const amt = cur + (target - cur) * (1 - Math.exp(-f.dt * 3));
			conAmt[key] = amt < 0.005 ? 0 : amt;
			if (!conAmt[key]) continue;
			ctx.strokeStyle = `rgba(${figureRgb}, ${0.4 * conAmt[key]})`;
			ctx.beginPath();
			for (const [a, b] of CONSTELLATIONS[key].lines) {
				const ia = catIndex.get(a);
				const ib = catIndex.get(b);
				if (ia === undefined || ib === undefined || !catVis[ia] || !catVis[ib]) continue;
				ctx.moveTo(catX[ia], catY[ia]);
				ctx.lineTo(catX[ib], catY[ib]);
			}
			ctx.stroke();
		}

		// 2. traced-back lines
		const traceRgb = colourful ? hexRgb(palette.tip2 ?? palette.tip) : '255, 255, 255';
		traces = traces.filter((t) => f.t - t.born < TRACE_SECONDS);
		ctx.lineWidth = 1;
		for (const t of traces) {
			const age = (f.t - t.born) / TRACE_SECONDS;
			ctx.strokeStyle = `rgba(${traceRgb}, ${0.55 * Math.pow(1 - age, 1.5)})`;
			ctx.beginPath();
			let pen = false;
			for (let k = 0; k <= 24; k++) {
				const pt = gc(t.p0, t.d, -t.back * (1 - k / 24));
				if (pt[2] > -0.05 && project(pt)) {
					if (pen) ctx.lineTo(out[0], out[1]);
					else ctx.moveTo(out[0], out[1]);
					pen = true;
				} else pen = false;
			}
			ctx.stroke();
		}

		// 3. the meteors
		const headRgb = colourful ? hexRgb(palette.tip) : '255, 255, 255';
		const trainRgb = colourful ? hexRgb(palette.tip) : '235, 235, 235';
		meteors = meteors.filter((m) => f.t - m.born < m.dur + 0.4 + m.train + 8);
		for (const m of meteors) {
			const age = f.t - m.born;
			const run = Math.min(1, age / m.dur);
			const afterwards = Math.max(0, age - m.dur); // the time since the head was extinguished
			const headS = m.len * run;
			// the visible streak: from the tail to the head, and it shrinks toward the end of the path after the head is gone
			const tailLen = m.len * 0.4;
			const tailS = age <= m.dur ? Math.max(0, headS - tailLen) : Math.min(m.len, m.len - tailLen + (tailLen * afterwards) / 0.35);
			if (afterwards < 0.35) {
				const fade = age <= m.dur ? 1 : 1 - afterwards / 0.35;
				const a = project(gc(m.p0, m.d, tailS));
				const ax = out[0];
				const ay = out[1];
				const b = project(gc(m.p0, m.d, headS));
				if (a && b) {
					const bx = out[0];
					const by = out[1];
					const grad = ctx.createLinearGradient(ax, ay, bx, by);
					grad.addColorStop(0, `rgba(${headRgb}, 0)`);
					grad.addColorStop(1, `rgba(${headRgb}, ${0.85 * m.q * fade})`);
						if (lensZoom > 1) lensSegs.push({ ax, ay, bx, by, q: m.q, fade, head: age <= m.dur });
						ctx.globalAlpha = 1;
						ctx.strokeStyle = grad;
					ctx.lineCap = 'round';
					ctx.lineWidth = (0.9 + 2 * m.q) * unit;
					ctx.beginPath();
					ctx.moveTo(ax, ay);
					ctx.lineTo(bx, by);
					ctx.stroke();
					if (age <= m.dur) {
						const d = (3 + 9 * m.q) * unit;
						ctx.globalAlpha = Math.min(1, 0.4 + m.q);
						ctx.drawImage(sprite(headRgb), bx - d / 2, by - d / 2, d, d);
					}
				}
			}
			// a glowing train of the brightest: it lingers along the whole path and fades
			if (m.train && age > m.dur * 0.5) {
				const life = 1 - (age - m.dur * 0.5) / m.train;
				if (life > 0) {
					const a = project(m.p0);
					const ax = out[0];
					const ay = out[1];
					const b = project(gc(m.p0, m.d, m.len * Math.min(1, run + 0.001)));
					if (a && b) {
						ctx.globalAlpha = 1;
						ctx.strokeStyle = `rgba(${trainRgb}, ${0.22 * life * life})`;
						ctx.lineWidth = 3 * unit;
						ctx.beginPath();
						ctx.moveTo(ax, ay);
						ctx.lineTo(out[0], out[1]);
						ctx.stroke();
					}
				}
			}
		}
		ctx.globalAlpha = 1;
		ctx.globalCompositeOperation = 'source-over';

		// 3b. the label of the hovered star: its name, and under it its constellation, with a faint ring round the star
		if (hoverStar >= 0 && hoverAmt > 0.02 && catVis[hoverStar] && !(lensZoom > 1 && lensAmt > 0.05)) { // (not while the lens is on: it names the star beside its ring)
			const x = catX[hoverStar];
			const y = catY[hoverStar];
			const toRight = x < w - 240 * Math.max(0.7, unit);
			const px = Math.max(12, 13 * unit);
			// a finger hides what is beside the star: on a touch screen the two lines are centred above it, or below it near the top
			const touch = matchMedia('(pointer: coarse)').matches;
			let tx = x + (toRight ? 17 : -17) * Math.max(0.8, unit);
			let ty = y; // the middle of the two lines
			if (touch) {
				ctx.font = `500 ${px}px system-ui, -apple-system, 'Segoe UI', sans-serif`;
				const half = Math.max(ctx.measureText(itemName[hoverStar]).width, ctx.measureText(itemSub[hoverStar]).width) / 2;
				tx = Math.max(half + 8, Math.min(w - half - 8, x));
				ty = y - 28 - px * 1.4;
				if (ty < px * 2) ty = y + 28 + px;
			}
			ctx.globalAlpha = 0.4 * hoverAmt;
			ctx.strokeStyle = `rgb(${figureRgb})`;
			ctx.lineWidth = 1;
			ctx.beginPath();
			ctx.arc(x, y, 9 * Math.max(0.8, unit), 0, Math.PI * 2);
			ctx.stroke();
			ctx.textAlign = touch ? 'center' : toRight ? 'left' : 'right';
			ctx.textBaseline = 'middle';
			ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
			ctx.shadowBlur = 5;
			ctx.globalAlpha = 0.95 * hoverAmt;
			ctx.fillStyle = '#ffffff';
			ctx.font = `500 ${px}px system-ui, -apple-system, 'Segoe UI', sans-serif`;
			ctx.fillText(itemName[hoverStar], tx, ty - px * 0.45);
			ctx.globalAlpha = 0.65 * hoverAmt;
			ctx.font = `${Math.max(11, px - 2)}px system-ui, -apple-system, 'Segoe UI', sans-serif`;
			ctx.fillText(itemSub[hoverStar], tx, ty + px * 0.85);
			ctx.shadowBlur = 0;
			ctx.globalAlpha = 1;
		}

		// 4. the arrivals: a Poisson process, with a rate that follows the radiant's altitude and the width of the view
		const radiantUp = Math.max(0, radiant[2]);
		const view = Math.min(2, Math.pow(fov / (70 * DEG), 2));
		const showerRate = SHOWER_RATE * radiantUp * view;
		const sporadicRate = SPORADIC_RATE * view;
		const guard = f.t < 1.2 ? 0 : 1; // a short quiet at the start
		if (guard && Math.random() < 1 - Math.exp(-showerRate * f.dt)) spawn(f, true);
		if (guard && Math.random() < 1 - Math.exp(-sporadicRate * f.dt)) spawn(f, false);
		if (f.t > 1.5 && meteors.length === 0 && f.t < 4) spawn(f, true); // so the page does not open on an empty sky
		// and now and then a radio ping with nothing to see: a meteor too faint for the eye
		if (f.t > nextPing) {
			if (nextPing > 0) f.fx({ kind: 'ping', pan: rnd(-0.6, 0.6), size: rnd(0.05, 0.25), delay: 0 });
			nextPing = f.t + rnd(7, 16);
		}
	};

	return {
		name: 'Geminids',
		gestures: { click: 'custom', wheel: 'custom', drag: true },
		reset(ctx: CanvasRenderingContext2D, width: number, height: number, palette: Palette) {
			w = width;
			h = height;
			if (!nStars) buildStars();
			meteors = [];
				traces = [];
				stormQueue = [];
				dust = [];
				bolts = [];
				visitQ = [];
				stormT = -1;
				fclicks = [];
				saucers = [];
				saucerIn = 1.5;
				cowIn = typeof location !== "undefined" && /[?&]cow/.test(location.search) ? 1.5 : rnd(20, 45); // (?cow in the address: the cow comes at once, for testing)
				started = false;
			skyClock = 0;
			skyRate = lensZoom > 1 ? 0 : 1;
			hoverStar = -1;
			hoverAmt = 0;
			pinStar = -1;
			nextPing = 0;
			nextRadio = 0;
			nextTick = 0;
			vAz = vAlt = 0;
			ctx.globalCompositeOperation = 'source-over';
			ctx.fillStyle = palette.bg;
			ctx.fillRect(0, 0, w, h);
		},
			draw: frame,
			/** The telescope's setting from the control bar: None or 10x. */
			applySetting(state: string) {
saucersOn = state === 'on'; // the flying saucers, on or off (24 Nov 2026)
				if (!saucersOn) saucers = [];
				saucerIn = 1.2;
				cowIn = typeof location !== "undefined" && /[?&]cow/.test(location.search) ? 1.5 : rnd(20, 45); // (?cow in the address: the cow comes at once, for testing)
				// the telescope (22 Nov 2026) is kept in this file but is not reachable from the control bar now: to bring it back, give the
				// Geminids' setting in themes/index.ts a state 'x10' again
				lensZoom = state === 'x10' ? 10 : 1;
				if (lensZoom === 1) {
					lensAmt = 0;
					lockStar = -1;
				} else skyRate = 0; // the sky stops at once, so nothing is still moving when you aim
			},
			/**
			 * The telescope: a round lens that follows the pointer (it stays a few seconds after the pointer stops, as the star names
			 * do) and shows the sky around it magnified 5 or 25 times, redrawn sharp (not a blown-up picture): the stars, many more
			 * faint stars that only a telescope shows (made up in a fixed pattern from the sky position, so the same patch of sky
			 * always shows the same stars), and the meteors, which cross it much faster. Drawn on the overlay layer, with a ring.
			 */
				overlay(ctx: CanvasRenderingContext2D, f: Frame) {
					stormWash(ctx, f);
				drawDust(ctx, f);
				drawSaucers(ctx, f);
				drawBolts(ctx, f);
				if (lensZoom <= 1) return;
				const want = f.pointerIn ? 1 : 0;
				if (f.pointerIn) {
					if (!lensSeen) {
						lensX = f.px;
						lensY = f.py;
						lensSeen = true;
					}
					// magnetic lock-on: a named star close to the pointer (within 70% of the ring's radius once magnified, which is only
					// a few pixels on the main screen) pulls the lens onto itself, and keeps it until the pointer moves well away
					const capR = (0.7 * 0.13 * Math.min(w, h)) / lensZoom;
					let tx = f.px;
					let ty = f.py;
					let best = -1;
					const wasLocked = lockStar >= 0;
					let bestD = wasLocked ? capR * 1.35 : capR; // already locked: harder to shake off
					for (let i = 0; i < nCat; i++) {
						if (!scrOk[i]) continue;
						const dd = Math.hypot(scrX[i] - f.px, scrY[i] - f.py);
						if (dd < bestD) {
							bestD = dd;
							best = i;
						}
					}
					lockStar = best;
					if (best >= 0) {
						const pull = Math.min(1, 1.25 * (1 - (bestD / (capR * (wasLocked ? 1.35 : 1))) ** 2));
						tx = f.px + (scrX[best] - f.px) * pull;
						ty = f.py + (scrY[best] - f.py) * pull;
					}
					const k = 1 - Math.exp(-f.dt * 14);
					lensX += (tx - lensX) * k;
					lensY += (ty - lensY) * k;
				}
				lensAmt += (want - lensAmt) * (1 - Math.exp(-f.dt * 6));
				if (lensAmt < 0.02) return;
				const unit = Math.min(w, h) / 800;
				const R = 0.13 * Math.min(w, h);
				const Z = lensZoom;
				const colourful = f.palette.tip !== '#ffffff';
				ctx.save();
				ctx.globalAlpha = lensAmt;
				// the glass: the lens hides the picture under it, and shows the sky again, magnified
				ctx.beginPath();
				ctx.arc(lensX, lensY, R, 0, Math.PI * 2);
				ctx.clip();
				ctx.fillStyle = f.palette.bg;
				ctx.fillRect(lensX - R, lensY - R, 2 * R, 2 * R);
				ctx.globalCompositeOperation = 'lighter';
				const grow = 1 + 0.32 * Math.log2(Z); // the stars look bigger in a telescope, but not by the full zoom
				// the real deep-sky objects that fall in the lens: their glow, then their real stars (about the same stars a pair of
				// binoculars shows), and, if the middle of the lens is on one, its name beside the ring
				let objCand = -1;
				{
					const vL = unproject(lensX, lensY);
					const rLens = R / (focal * Z);
					const cT = Math.cos(lastTheta);
					const sT = Math.sin(lastTheta);
					for (let k = 0; k < DS.length; k++) {
						const d = DS[k];
						const pc = toHorizon(d.cr, d.sr, d.cd, d.sd, cT, sT);
						if (pc[2] < 0.02) continue;
						const angle = Math.acos(Math.max(-1, Math.min(1, dot(vL, pc))));
						const half = (Math.max(d.o.maj, d.o.min) / 60) * DEG * 0.5;
						if (angle > half + rLens + 0.01) continue;
						glowObj(ctx, k, Z, Math.min(1, 0.35 + d.o.glow * 1.4) * lensAmt, colourful ? d.o.tint : '255, 255, 255', cT, sT, lensX, lensY);
						const sr = d.o.stars;
						for (let i = 0; i < sr.length; i += 3) {
							const p = toHorizon(Math.cos(sr[i] * DEG), Math.sin(sr[i] * DEG), Math.cos(sr[i + 1] * DEG), Math.sin(sr[i + 1] * DEG), cT, sT);
							if (p[2] < 0.02 || !project(p)) continue;
							const x = lensX + Z * (out[0] - lensX);
							const y = lensY + Z * (out[1] - lensY);
							if (Math.hypot(x - lensX, y - lensY) > R + 8) continue;
							const m = sr[i + 2];
							const sd = (1.8 + Math.max(0, 8.5 - m) * 0.75) * unit * 2.1;
							ctx.globalAlpha = lensAmt * Math.max(0.28, Math.min(1, 0.95 - 0.075 * (m - 2)));
							ctx.drawImage(sprite(colourful ? '225, 235, 255' : '255, 255, 255'), x - sd / 2, y - sd / 2, sd, sd);
						}
						if (angle < Math.max(half * 0.7, rLens * 0.5)) objCand = k; // the middle of the lens is on it: within most of its half-size, or half of the lens radius for the small ones
					}
				}
				// the stars of the catalogue that fall in the lens (and, among the named ones, the one nearest the middle)
				let tagCand = -1;
				let tagD = 0.16 * R;
				let tagX = 0;
				let tagY = 0;
				let tagSize = 0;
				for (let i = 0; i < nStars; i++) {
					if (!scrOk[i]) continue;
					const x = lensX + Z * (scrX[i] - lensX);
					const y = lensY + Z * (scrY[i] - lensY);
					const d = scrD[i] * grow;
					const away = Math.hypot(x - lensX, y - lensY);
					if (i < nCat && away < tagD) {
						tagD = away;
						tagCand = i;
						tagX = x;
						tagY = y;
						tagSize = d;
					}
					if (away > R + d) continue;
					ctx.globalAlpha = lensAmt * Math.min(1, scrA[i] * 1.15);
					ctx.drawImage(sprite(colourful || sMag[i] < 3 ? sTint[i] : '255, 255, 255'), x - d / 2, y - d / 2, d, d);
				}
				// the faint stars only a telescope shows: a fixed pattern over the sky (cells equal in area: 0.12 degrees across)
				{
					const cosL = COS_LAT;
					const sinL = SIN_LAT;
					const v = unproject(lensX, lensY);
					const sinDec0 = Math.max(-1, Math.min(1, v[1] * cosL + v[2] * sinL));
					const dec0 = Math.asin(sinDec0);
					const hA = Math.atan2(-v[0], v[2] * cosL - v[1] * sinL);
					const ra0 = lastTheta - hA;
					const r = R / (focal * Z); // the lens's radius as an angle in the sky
					const c = 0.0021; // the cell size, in radians (and in the sine of the declination)
					const cosD0 = Math.max(0.05, Math.cos(dec0));
					const raSpan = Math.min(Math.PI, r / cosD0);
					const i0 = Math.floor((ra0 - raSpan) / c);
					const i1 = Math.floor((ra0 + raSpan) / c);
					const j0 = Math.floor(Math.sin(Math.max(-1.5, dec0 - r)) / c);
					const j1 = Math.floor(Math.sin(Math.min(1.5, dec0 + r)) / c);
const shown = 0.16; // the share of the made-up faint stars that the lens shows (about 70 in it)
					const tint = ['255, 255, 255', '235, 242, 255', '255, 246, 232', '210, 226, 255'];
					const cosT = Math.cos(lastTheta);
					const sinT = Math.sin(lastTheta);
					if ((i1 - i0 + 1) * (j1 - j0 + 1) < 12000) {
						for (let ci = i0; ci <= i1; ci++) {
							for (let cj = j0; cj <= j1; cj++) {
								for (let s = 0; s < 3; s++) {
									if (h3(ci, cj, s * 5 + 1) > 0.7) continue; // about two stars to a cell
									const depth = h3(ci, cj, s * 5 + 2); // 0 bright, 1 faint: a telescope shows more of the faint ones the more it magnifies
									if (depth > shown) continue;
									const ra = (ci + h3(ci, cj, s * 5 + 3)) * c;
									const sd = (cj + h3(ci, cj, s * 5 + 4)) * c;
									if (sd < -1 || sd > 1) continue;
									const cd = Math.sqrt(1 - sd * sd);
									const p = toHorizon(Math.cos(ra), Math.sin(ra), cd, sd, cosT, sinT);
									if (p[2] < 0.02 || !project(p)) continue;
									const x = lensX + Z * (out[0] - lensX);
									const y = lensY + Z * (out[1] - lensY);
									if (Math.hypot(x - lensX, y - lensY) > R + 4) continue;
									const look = 1 - depth / Math.max(shown, 0.05); // 1 brightest of those shown, 0 the faintest
									const tw = 1 - 0.2 * (0.5 + 0.5 * Math.sin(f.t * (2 + 3 * h3(ci, cj, s * 5 + 3)) + 7 * h3(ci, cj, s * 5 + 4)));
									const d = (2.2 + 3.2 * look) * unit * 2.1;
									ctx.globalAlpha = lensAmt * (0.3 + 0.55 * look) * tw;
									ctx.drawImage(sprite(colourful ? tint[Math.floor(h3(ci, cj, s * 5 + 4) * 4)] : '255, 255, 255'), x - d / 2, y - d / 2, d, d);
								}
							}
						}
					}
				}
				// the meteors that cross it, larger and faster
				const headRgb = colourful ? hexRgb(f.palette.tip) : '255, 255, 255';
				ctx.lineCap = 'round';
				for (const sg of lensSegs) {
					const ax = lensX + Z * (sg.ax - lensX);
					const ay = lensY + Z * (sg.ay - lensY);
					const bx = lensX + Z * (sg.bx - lensX);
					const by = lensY + Z * (sg.by - lensY);
					if (Math.min(Math.hypot(ax - lensX, ay - lensY), Math.hypot(bx - lensX, by - lensY)) > 3 * R && Math.hypot((ax + bx) / 2 - lensX, (ay + by) / 2 - lensY) > 3 * R) continue;
					const grad = ctx.createLinearGradient(ax, ay, bx, by);
					grad.addColorStop(0, `rgba(${headRgb}, 0)`);
					grad.addColorStop(1, `rgba(${headRgb}, ${0.85 * sg.q * sg.fade})`);
					ctx.globalAlpha = lensAmt;
					ctx.strokeStyle = grad;
					ctx.lineWidth = (0.9 + 2 * sg.q) * unit * Math.pow(Z, 0.5);
					ctx.beginPath();
					ctx.moveTo(ax, ay);
					ctx.lineTo(bx, by);
					ctx.stroke();
					if (sg.head) {
						const d = (3 + 9 * sg.q) * unit * grow;
						ctx.globalAlpha = lensAmt * Math.min(1, 0.4 + sg.q);
						ctx.drawImage(sprite(headRgb), bx - d / 2, by - d / 2, d, d);
					}
				}
				ctx.globalCompositeOperation = 'source-over';
				// the named star at the middle: a thin ring round it, with no text (its name goes beside the ring, outside the glass)
				if (tagCand >= 0) tagStar = tagCand;
				else if (objCand >= 0) tagStar = deepBase + objCand;
				tagAmt += ((tagCand >= 0 || objCand >= 0 ? 1 : 0) - tagAmt) * (1 - Math.exp(-f.dt * 7));
				if (tagCand < 0 && objCand < 0 && tagAmt < 0.02) tagStar = -1;
				const figRgb = colourful ? hexRgb(f.palette.tip2 ?? f.palette.tip) : '255, 255, 255';
				if (tagStar >= 0 && tagStar < nCat && tagAmt > 0.02) {
					const sx = tagCand >= 0 ? tagX : lensX;
					const sy = tagCand >= 0 ? tagY : lensY;
					ctx.globalAlpha = lensAmt * 0.8 * tagAmt;
					ctx.strokeStyle = `rgb(${figRgb})`;
					ctx.lineWidth = 1.2;
					ctx.beginPath();
					ctx.arc(sx, sy, Math.max(10, (tagCand >= 0 ? tagSize : 14) * 0.5 + 6) * Math.max(0.8, unit), 0, Math.PI * 2);
					ctx.stroke();
				}
				// a soft shading toward the edge, as in a real eyepiece
				const shade = ctx.createRadialGradient(lensX, lensY, R * 0.6, lensX, lensY, R);
				shade.addColorStop(0, 'rgba(0, 0, 0, 0)');
				shade.addColorStop(1, 'rgba(0, 0, 0, 0.55)');
				ctx.globalAlpha = lensAmt;
				ctx.fillStyle = shade;
				ctx.fillRect(lensX - R, lensY - R, 2 * R, 2 * R);
				ctx.restore();
				// the ring, a pair of fine tick marks to show where the middle is, and the zoom
				ctx.save();
				ctx.globalAlpha = lensAmt;
				ctx.strokeStyle = 'rgba(232, 238, 255, 0.8)';
				ctx.lineWidth = Math.max(2, 3 * unit);
				ctx.beginPath();
				ctx.arc(lensX, lensY, R, 0, Math.PI * 2);
				ctx.stroke();
				ctx.strokeStyle = 'rgba(232, 238, 255, 0.22)';
				ctx.lineWidth = 1;
				ctx.beginPath();
				ctx.arc(lensX, lensY, R + 5 * Math.max(0.8, unit), 0, Math.PI * 2);
				ctx.stroke();
				ctx.strokeStyle = 'rgba(232, 238, 255, 0.5)';
				ctx.beginPath();
				const tk = 10 * Math.max(0.8, unit);
				for (const [ux, uy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
					ctx.moveTo(lensX + ux * (R - 3), lensY + uy * (R - 3));
					ctx.lineTo(lensX + ux * (R - 3 - tk), lensY + uy * (R - 3 - tk));
				}
				ctx.stroke();
				ctx.restore();
				// the name of the star at the middle, beside the ring (outside the glass): its name, and under it its constellation,
				// with a short line to the ring; on the side with more room
				if (tagStar >= 0 && tagAmt > 0.02) {
					const toRight = lensX + R < w - 250 * Math.max(0.7, unit);
					const dir = toRight ? 1 : -1;
					const px = Math.max(12, 13 * unit);
					const x0 = lensX + dir * (R + 4);
					const x1 = lensX + dir * (R + 22 * Math.max(0.8, unit));
					ctx.save();
					ctx.globalAlpha = tagAmt;
					ctx.strokeStyle = 'rgba(232, 238, 255, 0.55)';
					ctx.lineWidth = 1;
					ctx.beginPath();
					ctx.moveTo(x0, lensY);
					ctx.lineTo(x1, lensY);
					ctx.stroke();
					ctx.textAlign = toRight ? 'left' : 'right';
					ctx.textBaseline = 'middle';
					ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
					ctx.shadowBlur = 5;
					ctx.fillStyle = '#ffffff';
					ctx.font = `500 ${px}px system-ui, -apple-system, 'Segoe UI', sans-serif`;
					ctx.fillText(itemName[tagStar], x1 + dir * 6, lensY - px * 0.5);
					ctx.globalAlpha = tagAmt * 0.7;
					ctx.font = `${Math.max(11, px - 2)}px system-ui, -apple-system, 'Segoe UI', sans-serif`;
					ctx.fillText(itemSub[tagStar], x1 + dir * 6, lensY + px * 0.8);
					ctx.restore();
				}
			},
			/** Dragging (or the arrow keys) turns the gaze in the direction of the drag, with a glide when it is let go. */
		drag(dx: number, dy: number, f: Frame, fromKey?: boolean) {
			const perPx = fov / w; // one pixel of drag is one pixel's worth of sky
			// "Grab" (the default, as in map and planetarium apps): the sky follows the pointer, so the gaze goes the other way.
			// The arrow keys turn the gaze directly (right arrow looks right).
			const dir = fromKey ? 1 : -1;
			const dAz = dir * dx * perPx;
			const dAlt = dir * -dy * perPx;
			az += dAz;
			alt += dAlt;
			const dt = Math.max(f.dt, 0.016);
			vAz = 0.5 * vAz + (0.5 * dAz) / dt;
			vAlt = 0.5 * vAlt + (0.5 * dAlt) / dt;
			dragged = true;
		},
		/** The wheel changes the width of the view (and with it how many meteors are in view). */
		wheel(deltaY: number) {
			fovTarget = Math.max(32 * DEG, Math.min(100 * DEG, fovTarget * Math.exp(Math.max(-120, Math.min(120, deltaY)) * 0.0012)));
		},
		/** A click on a recent meteor traces its path backward. The lines of the shower's meteors meet at the radiant. */
			// where the gaze points, as plain technical data for the top right corner (2 Dec 2026): the azimuth (degrees clockwise from north)
				// and the altitude (degrees above the horizon)
				status() {
					const a = ((Math.round(az / DEG) % 360) + 360) % 360;
					// the compass point (eight of them) beside the azimuth
					const point = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.floor((((az / DEG) % 360) + 360 + 22.5) % 360 / 45)];
					return `Azimuth ${a}° (${point}), altitude ${Math.round(alt / DEG)}°`;
				},
				// the name of the saucer (or the cow) under the pointer, shown while the animation is paused (27 Nov 2026)
			nameAt(x: number, y: number) {
				let best: Saucer | null = null;
				let bd = Infinity;
				for (const s of saucers) {
					if (!s.shown || s.state !== 0) continue;
					const d = Math.hypot(x - s.sx, y - s.sy);
					if (d < Math.max(s.r * 1.15, 18) && d < bd) {
						bd = d;
						best = s;
					}
				}
				return best ? (best.kind === 4 ? 'Spacemoo, abducted' : SAUCER_NAMES[best.kind]) : null;
			},
			click(x: number, y: number, f: Frame) {
				// five quick clicks: the finale (a meteor storm, or with the saucers on a visit), then a rest of 15 s
				const nowMs = performance.now();
				fclicks.push(nowMs);
				if (fclicks.length > 5) fclicks.shift();
				if (fclicks.length === 5 && nowMs - fclicks[0] <= 2500 && f.t - lastFinale > 15) {
					fclicks = [];
					lastFinale = f.t;
					track(saucersOn ? 'zen-finale/geminids-saucers' : 'zen-finale/geminids-storm');
					if (saucersOn) spawnFleet(f);
					else startStorm(f);
					return;
				}
				// a click on a flying saucer makes it scoot
				let hit: Saucer | null = null;
				let hitD = Infinity;
				for (const s of saucers) {
					if (!s.shown || s.state !== 0) continue;
					const dd = Math.hypot(x - s.sx, y - s.sy);
					if (dd < Math.max(24 * Math.max(0.8, Math.min(w, h) / 800), s.r * 1.2) && dd < hitD) {
						hit = s;
						hitD = dd;
					}
				}
				if (hit) {
					scoot(hit, f);
					return;
				}
			let best: Meteor | null = null;
			let bestD = 70;
			for (const m of meteors) {
				if (f.t - m.born > m.dur + 8) continue;
				if (!project(m.p0)) continue;
				const ax = out[0];
				const ay = out[1];
				if (!project(gc(m.p0, m.d, m.len))) continue;
				const bx = out[0];
				const by = out[1];
				// the distance from the click to the segment
				const vx = bx - ax;
				const vy = by - ay;
				const l2 = vx * vx + vy * vy || 1;
				const t = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / l2));
				const dd = Math.hypot(x - (ax + t * vx), y - (ay + t * vy));
				if (dd < bestD) {
					bestD = dd;
					best = m;
				}
			}
			if (!best) {
				// no meteor there: a tap on a named star shows its name for a few seconds (a touch screen has no hover)
				let tapped = -1;
				let tapD = 40 * Math.max(0.8, Math.min(w, h) / 800);
				for (let i = 0; i < nItems; i++) {
					if (!catVis[i]) continue;
					const dd = Math.hypot(catX[i] - x, catY[i] - y);
					if (dd < tapD) {
						tapD = dd;
						tapped = i;
					}
				}
				if (tapped >= 0) {
					pinStar = tapped;
					pinUntil = f.t + 5;
				} else {
					shoot(f, x, y); // empty sky: a Geminid shoots from the radiant through the click
				}
				return;
			}
			const back = best.shower ? Math.min(2.2, best.theta * 1.12) : 60 * DEG;
			traces.push({ p0: best.p0, d: best.d, back, born: f.t });
			if (traces.length > 10) traces.shift();
		},
	};
}
