// Kaleidoscope: a handful of slow, curling lines drift across the window and are mirrored
// around the centre in eight folds, so each stroke blooms into a pattern. Old strokes fade
// away. As the visitor "breathes in", the lines are drawn toward the pointer; as they
// breathe out, they let go and drift outward. The whole pattern also glides toward the pointer, so the
// visitor sees it follow them. A click makes it pull back like a Mimosa leaf, and the scroll wheel
// pulls it up and open where the pointer is.
//
// Colour: with colour on, the newest stretch of every line (its tip) is drawn in a bright, almost
// neon colour. As the line gets older, that stretch is painted over in the palette's mid tone, and
// later in near-white. So each tip starts neon and its trail fades to white.
import type { Frame, Theme } from '../engine';
import type { NoteEvent } from '../score';
import { rgba, type Palette } from '../palettes';

const FOLDS = 8;
const AGENTS = 9;
const TIP_SECONDS = 1.8; // how long a stretch stays in the tip colour
const WHITE_SECONDS = 4.5;
const PULSE_SECONDS = 1.8; // how long a note's wave takes to spread and fade (was 3.2 s with a dashed ring, which was too much)

/** One short stretch of a line, kept with the exact placement it was drawn with, so it can be repainted. */
interface Seg {
	px: number;
	py: number;
	x: number;
	y: number;
	cx: number;
	cy: number;
	s0: number; // scale at the start of the stretch
	s1: number; // scale at its end
	t: number; // animation time when it was drawn
	mid: boolean; // already repainted in the mid tone
	white: boolean; // already repainted in near-white
	width: number;
}

interface Agent {
	x: number; // position relative to the centre
	y: number;
	heading: number;
	phase: number;
	px: number; // previous position, to draw a segment
	py: number;
	hist: Seg[];
}

export interface KaleidoscopeOptions {
	agents?: number; // how many curling lines
	alpha?: number; // 1 is full strength; less makes the lines a quiet backdrop for something else
	fade?: number; // how fast old drawing fades (per second); less makes longer trails
	rings?: boolean; // a ring spreads from the middle for each note
}

export function kaleidoscope(opts: KaleidoscopeOptions = {}): Theme {
	const AGENT_COUNT = opts.agents ?? AGENTS;
	const STRENGTH = opts.alpha ?? 1;
	const FADE = opts.fade ?? 2.2;
	const RINGS = opts.rings ?? true;
	let w = 0;
	let h = 0;
	let agents: Agent[] = [];
	let prevScale = 1;
	let fadeDebt = 0;
	let pulses: { t0: number; pitch: number; level: number }[] = [];

	const spawn = (i: number): Agent => {
		const a = Math.random() * Math.PI * 2;
		const r = Math.min(w, h) * (0.02 + Math.random() * 0.08);
		const x = Math.cos(a) * r;
		const y = Math.sin(a) * r;
		return { x, y, px: x, py: y, heading: a + (Math.random() - 0.5) * 1.5, phase: i * 1.7 + Math.random() * 3, hist: [] };
	};

	// Where the pattern sits and how big it is: it follows the pointer, shrinks after a click and grows with the wheel.
	const placement = (f: Frame) => {
		const follow = 0.5 + 0.4 * f.bloom;
		const cx = w / 2 + (f.ax - w / 2) * follow;
		const cy = h / 2 + (f.ay - h / 2) * follow;
		const s = Math.max(0.12, (1 - 0.88 * f.retreat) * (1 + 0.9 * f.bloom));
		return { cx, cy, s };
	};

	const move = (g: Agent, f: Frame, unit: number, i: number) => {
		const { cx, cy, s } = placement(f);
		const tx = (f.ax - cx) / s; // the pointer, in the pattern's own coordinates
		const ty = (f.ay - cy) / s;
		// a slow wandering turn, different for every line
		const wander = Math.sin(f.t * 0.31 + g.phase + g.x * 0.004) + Math.sin(f.t * 0.17 + g.phase * 1.3 + g.y * 0.005);
		g.heading += wander * 0.9 * f.dt;
		// breathing in pulls toward the pointer, breathing out lets go
		const want = Math.atan2(ty - g.y, tx - g.x);
		let diff = want - g.heading;
		diff = Math.atan2(Math.sin(diff), Math.cos(diff));
		g.heading += diff * (0.4 + 0.6 * f.breath) * 1.5 * f.dt;
		const speed = (26 + 14 * Math.sin(f.t * 0.2 + i)) * unit;
		g.px = g.x;
		g.py = g.y;
		g.x += Math.cos(g.heading) * speed * f.dt;
		g.y += Math.sin(g.heading) * speed * f.dt;
		// and a little outward drift while breathing out
		const r = Math.hypot(g.x, g.y) || 1;
		const out = (1 - f.breath) * 7 * unit * f.dt;
		g.x += (g.x / r) * out;
		g.y += (g.y / r) * out;
	};

	/** Draw one stretch of a line, eight times round and mirrored, in one path. */
	const trace = (ctx: CanvasRenderingContext2D, q: Seg, colour: string, width: number) => {
		ctx.beginPath();
		for (let k = 0; k < FOLDS; k++) {
			const a = (Math.PI * 2 * k) / FOLDS;
			const c = Math.cos(a);
			const sn = Math.sin(a);
			const px = q.px * q.s0;
			const py = q.py * q.s0;
			const x = q.x * q.s1;
			const y = q.y * q.s1;
			ctx.moveTo(q.cx + px * c - py * sn, q.cy + px * sn + py * c);
			ctx.lineTo(q.cx + x * c - y * sn, q.cy + x * sn + y * c);
			ctx.moveTo(q.cx + px * c + py * sn, q.cy + px * sn - py * c);
			ctx.lineTo(q.cx + x * c + y * sn, q.cy + x * sn - y * c);
		}
		ctx.strokeStyle = colour;
		ctx.lineWidth = width;
		ctx.stroke();
	};

	const frame = (f: Frame) => {
		const { ctx, palette } = f;
		const unit = Math.min(w, h) / 800;
		const colourful = palette.tip !== '#ffffff';
		// fade the old drawing toward the background, so lines leave soft trails
		ctx.globalCompositeOperation = 'source-over';
		// while the pattern is pulled back, the old drawing clears faster
		// (in steps of at least 8 %: a tiny fade every frame rounds to nothing in 8-bit pixels, so faint ghosts never clear,
		// which showed up as a growing stack of concentric rings behind each wave)
		fadeDebt += 1 - Math.exp(-f.dt * (FADE + 5 * f.retreat));
		if (fadeDebt >= 0.08) {
			ctx.fillStyle = rgba(palette.bg, fadeDebt);
			ctx.fillRect(0, 0, w, h);
			fadeDebt = 0;
		}
		ctx.lineCap = 'round';
		const limit = Math.min(w, h) * 0.62;
		const { cx, cy, s } = placement(f);
		const alpha = Math.min(0.95, (0.5 + 0.2 * f.breath + 0.25 * f.bloom) * STRENGTH);
		const width = (1 + 0.9 * f.breath) * (1 + 0.5 * f.bloom);

		// 1. repaint the stretches that have grown old: first in the mid tone, then in near-white
		if (colourful) {
			ctx.globalCompositeOperation = 'source-over';
			for (const g of agents) {
				for (const q of g.hist) {
					const age = f.t - q.t;
					if (!q.mid && age >= TIP_SECONDS) {
						q.mid = true;
						trace(ctx, q, rgba(palette.colors[0], 0.7), q.width + 0.8);
					}
					if (!q.white && age >= WHITE_SECONDS) {
						q.white = true;
						trace(ctx, q, rgba(palette.colors[2], 0.75), q.width + 0.8);
					}
				}
				while (g.hist.length && f.t - g.hist[0].t > WHITE_SECONDS + 0.2) g.hist.shift();
			}
		}

		// 2. move the lines and draw their new stretch, in the tip colour
		ctx.globalCompositeOperation = 'lighter';
		agents.forEach((g, i) => {
			move(g, f, unit, i);
			if (Math.hypot(g.x, g.y) > limit) {
				agents[i] = spawn(i);
				return;
			}
			const q: Seg = { px: g.px, py: g.py, x: g.x, y: g.y, cx, cy, s0: prevScale, s1: s, t: f.t, mid: false, white: false, width };
			if (colourful) g.hist.push(q);
			trace(ctx, q, rgba(colourful ? palette.tip : palette.colors[i % palette.colors.length], colourful ? Math.min(1, alpha + 0.2) : alpha), colourful ? width * 1.5 : width);
		});
		prevScale = s;

		// 3. the waves for the notes are drawn on their own clear layer (see `overlay` below); here they only expire
		pulses = pulses.filter((p) => f.t - p.t0 < PULSE_SECONDS);
		ctx.globalCompositeOperation = 'source-over';
	};

	return {
		name: 'Kaleidoscope',
		reset(ctx: CanvasRenderingContext2D, width: number, height: number, palette: Palette) {
			w = width;
			h = height;
			ctx.globalCompositeOperation = 'source-over';
			ctx.fillStyle = palette.bg;
			ctx.fillRect(0, 0, w, h);
			agents = Array.from({ length: AGENT_COUNT }, (_, i) => spawn(i));
			// let the pattern grow for a few seconds out of sight, so the page does not open on a blank window
			prevScale = 1;
			pulses = [];
			const warm: Frame = { ctx, w, h, dt: 0.04, t: 0, breath: 0.3, ax: w / 2, ay: h / 2, retreat: 0, bloom: 0, px: 0, py: 0, pointerIn: false, palette, calm: false, play: () => {}, fx: () => {} };
			for (let i = 0; i < 70; i++) {
				warm.t += warm.dt;
				warm.breath = 0.5 + 0.5 * Math.sin(warm.t * 0.6);
				frame(warm);
			}
		},
		draw: frame,
		/**
		 * One plain radial wave for each note, drawn on a clear layer so it never leaves ghosts: a thin, crisp front with a
		 * short trail behind it (one smooth gradient, not separate rings) that dims quickly. A low note makes a wide, slow
		 * wave, a high note a small one.
		 */
		overlay(ctx: CanvasRenderingContext2D, f: Frame) {
			if (!pulses.length) return;
			const unit = Math.min(w, h) / 800;
			const { cx, cy, s } = placement(f);
			const hue = f.palette.tip !== '#ffffff' ? f.palette.tip : '#ffffff';
			ctx.globalCompositeOperation = 'lighter';
			for (const p of pulses) {
				const u = (f.t - p.t0) / PULSE_SECONDS;
				if (u < 0 || u >= 1) continue;
				const grow = 1 - Math.pow(1 - u, 2.2);
				const radius = unit * s * (30 + (330 - 180 * p.pitch) * grow);
				const life = Math.pow(1 - u, 2.4);
				const tail = Math.min(radius, 34 * unit * s * (0.4 + 0.6 * life)); // the trail's length, shrinking as it fades
				if (tail > 2) {
					const g = ctx.createRadialGradient(cx, cy, radius - tail, cx, cy, radius);
					g.addColorStop(0, rgba(hue, 0));
					g.addColorStop(1, rgba(hue, 0.28 * life));
					ctx.strokeStyle = g;
					ctx.lineWidth = tail;
					ctx.beginPath();
					ctx.arc(cx, cy, radius - tail / 2, 0, Math.PI * 2);
					ctx.stroke();
				}
				ctx.strokeStyle = rgba(hue, 0.7 * life); // the front
				ctx.lineWidth = 1.3;
				ctx.beginPath();
				ctx.arc(cx, cy, radius, 0, Math.PI * 2);
				ctx.stroke();
			}
			ctx.globalCompositeOperation = 'source-over';
		},
		note(ev: NoteEvent, f: Frame) {
			if (RINGS) pulses.push({ t0: f.t, pitch: ev.pitch, level: ev.level });
		},
	};
}
