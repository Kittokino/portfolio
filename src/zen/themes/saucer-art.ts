// The drawing of the Geminids' flying saucers, kept apart so that the theme and the private comparison page
// (src/pages/preview/saucer-lab.astro, never published) draw the very same thing.
//
// Four designs (27 Nov 2026), each drawn in chat first and approved by Supreo, in a glossy "emoji" style with its own colours:
//   0 the classic: a silver hull, a low blue glass dome (its base curved to the collar ring), five lights alternating red and blue;
//   1 the lander: a teal hull with grooves and amber lights, an amber four-pane cockpit under a chrome cap, three chrome legs with feet;
//   2 the bubble: a violet hull with lemon windows, a mint glass bubble with a cute lime alien (head and torso), gold antennae and legs;
//   3 the mothership: a wide graphite hull with orange-red dashes wrapping round the rim, warm windows on a flat dome, and a glowing
//     cyan cylinder under it. It is drawn bigger than the others (see SAUCER_SIZE).
// Everything is drawn in units where half the saucer's width is 1, with the middle of the hull at the origin, so it can be scaled to
// any size. With colour off the same shapes are drawn in greys.

/** The names of the designs (27 Nov 2026, so that each can be named precisely): the cow, drawn in cow-art.ts, is "Spacemoo" (its tooltip reads "Spacemoo, abducted"). Silver Classic was renamed Tin Bonnet on 27 Nov 2026; the other three keep their descriptive names. */
// (index 4 is the cow, drawn elsewhere; index 5 is Dashing Dolly, the fifth saucer, added 27 Nov 2026)
export const SAUCER_NAMES = ["Tin Bonnet", "Teal Lander", "Violet Bubble", "Graphite Mothership", "Spacemoo", "Dashing Dolly"];

/** How big each design is against the others (the mothership is the big one). */
export const SAUCER_SIZE = [1.28, 1.04, 1.04, 1.5, 1, 1.1];
export const SAUCER_KINDS = 6;

/** The half width of each design in its own drawing units (the drawing is scaled by 1 / this). */
const HALF = [98, 102, 102, 132, 100, 76];

const ACCENT = ['#6fb0ff', '#ffcf70', '#7df0c6', '#ff7a3a', '#ffffff', '#ff7ab8'];
const GLOW = ['122, 160, 255', '255, 207, 112', '155, 240, 208', '255, 106, 74', '255, 255, 255', '255, 122, 184'];

/** The colour of a saucer's streaks and glow. */
export const saucerAccent = (kind: number, colourful: boolean): string => (colourful ? ACCENT[kind % SAUCER_KINDS] : '#ffffff');

/**
 * The right-hand outline of Dashing Dolly's hull (in her drawing units, as offsets from her middle line at x = 86): the curve
 * M86 58 C112 58 146 78 152 112, sampled at eleven points. A rib is this outline with its offsets scaled by the sine of the rib's
 * angle round the vertical axis, which is what a meridian of the dome looks like from the side.
 */
const DOLLY_HULL: [number, number][] = (() => {
	const pts: [number, number][] = [];
	for (let i = 0; i <= 10; i++) {
		const u = i / 10;
		const a = (1 - u) ** 3;
		const b = 3 * (1 - u) ** 2 * u;
		const c = 3 * (1 - u) * u ** 2;
		const d = u ** 3;
		pts.push([a * 86 + b * 112 + c * 146 + d * 152 - 86, a * 58 + b * 58 + c * 78 + d * 112]);
	}
	return pts;
})();

const paths = new Map<string, Path2D>();
const pth = (d: string): Path2D => {
	let p = paths.get(d);
	if (!p) {
		p = new Path2D(d);
		paths.set(d, p);
	}
	return p;
};

const grey = (hex: string): string => {
	const n = parseInt(hex.slice(1), 16);
	const y = 0.3 * ((n >> 16) & 255) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255);
	const v = Math.min(255, Math.round(35 + y * 0.82));
	return `rgb(${v}, ${v}, ${v})`;
};

/**
 * Draws one saucer. kind: 0 to 3 (see the top). t is the time (the lights blink), phase differs per saucer. detail 0 to 1: how much
 * of the small detail to draw (the sparkles in the alien's eyes, the highlights), which is only worth it when the saucer is big.
 */
/** The dark alien silhouette of the Silver Classic (27 Nov 2026), in the dome's drawing units, its head centred on (0, -23). */
const drawAlienHead = (ctx: CanvasRenderingContext2D, c: (h: string) => string, bright: number) => {
	const head = new Path2D('M-18 -24C-18 -35-9 -38 0 -38S18 -35 18 -24C18 -16 8 -8 0 -8S-18 -16-18 -24Z');
	const g = ctx.createRadialGradient(-7, -33, 0, -7, -33, 30);
	g.addColorStop(0, c('#5a5a60'));
	g.addColorStop(0.6, c('#3a3a40'));
	g.addColorStop(1, c('#26262b'));
	ctx.fillStyle = g;
	ctx.fill(head);
	ctx.strokeStyle = c('#9aa0a8');
	ctx.globalAlpha *= 0.7 + 0.3 * bright;
	ctx.lineWidth = 0.8 + 1.2 * bright;
	ctx.stroke(new Path2D('M-18 -24C-18 -35-9 -38 0 -38'));
	ctx.globalAlpha /= 0.7 + 0.3 * bright;
	ctx.fillStyle = '#ffffff';
	for (const x of [-8.4, 8.4]) {
		ctx.beginPath();
		ctx.ellipse(x, -21, 6, 5, 0, 0, Math.PI * 2);
		ctx.fill();
	}
	ctx.fillStyle = c('#0e0e12');
	for (const x of [-8.4, 8.4]) {
		ctx.beginPath();
		ctx.arc(x, -20.6, 3.6, 0, Math.PI * 2);
		ctx.fill();
	}
	ctx.fillStyle = '#ffffff';
	for (const [x, y, r, a] of [[-9.8, -22.4, 1.3, 1], [7, -22.4, 1.3, 1], [-7.4, -18.8, 0.6, 0.85], [9.4, -18.8, 0.6, 0.85], [-10, -32, 0.8, 0.9], [6, -34, 0.6, 0.8], [12, -28, 0.7, 0.85]]) {
		ctx.globalAlpha *= a;
		ctx.beginPath();
		ctx.arc(x, y, r, 0, Math.PI * 2);
		ctx.fill();
		ctx.globalAlpha /= a;
	}
	ctx.strokeStyle = '#e8e8ee';
	ctx.lineWidth = 1;
	ctx.beginPath();
	ctx.moveTo(-2.6, -12.6);
	ctx.quadraticCurveTo(0, -10.6, 2.6, -12.6);
	ctx.stroke();
};

export function drawSaucer(ctx: CanvasRenderingContext2D, kind: number, t: number, phase: number, colourful: boolean, detail: number): void {
	const k = kind % SAUCER_KINDS;
	const tau = Math.PI * 2;
	const c = colourful ? (h: string) => h : grey;
	const W = HALF[k];
	ctx.save();
	ctx.scale(1 / W, 1 / W);
	ctx.lineJoin = 'round';
	ctx.lineCap = 'round';

	const lin = (x0: number, y0: number, x1: number, y1: number, stops: [number, string][]) => {
		const g = ctx.createLinearGradient(x0, y0, x1, y1);
		for (const [o, col] of stops) g.addColorStop(o, c(col));
		return g;
	};
	const rad = (x: number, y: number, r: number, stops: [number, string][]) => {
		const g = ctx.createRadialGradient(x, y, 0, x, y, r);
		for (const [o, col] of stops) g.addColorStop(o, c(col));
		return g;
	};
	const ell = (cx: number, cy: number, rx: number, ry: number, rot = 0) => {
		ctx.beginPath();
		ctx.ellipse(cx, cy, rx, ry, (rot * Math.PI) / 180, 0, tau);
	};
	const fillE = (cx: number, cy: number, rx: number, ry: number, style: string | CanvasGradient, alpha = 1, rot = 0) => {
		ell(cx, cy, rx, ry, rot);
		ctx.globalAlpha = alpha;
		ctx.fillStyle = style;
		ctx.fill();
		ctx.globalAlpha = 1;
	};
	const strokeE = (cx: number, cy: number, rx: number, ry: number, style: string, w: number, alpha = 1) => {
		ell(cx, cy, rx, ry);
		ctx.globalAlpha = alpha;
		ctx.strokeStyle = style;
		ctx.lineWidth = w;
		ctx.stroke();
		ctx.globalAlpha = 1;
	};
	const fillP = (d: string, style: string | CanvasGradient, alpha = 1) => {
		ctx.globalAlpha = alpha;
		ctx.fillStyle = style;
		ctx.fill(pth(d));
		ctx.globalAlpha = 1;
	};
	const strokeP = (d: string, style: string, w: number, alpha = 1) => {
		ctx.globalAlpha = alpha;
		ctx.strokeStyle = style;
		ctx.lineWidth = w;
		ctx.stroke(pth(d));
		ctx.globalAlpha = 1;
	};
	const dotC = (x: number, y: number, r: number, style: string | CanvasGradient, alpha = 1) => fillE(x, y, r, r, style, alpha);
	const white = 'rgba(255, 255, 255, 1)';

	// a soft glow round it, so it shows against the dark sky
	const gl = ctx.createRadialGradient(0, 8, 0, 0, 8, 1.45 * W);
	gl.addColorStop(0, colourful ? `rgba(${GLOW[k]}, 0.2)` : 'rgba(255, 255, 255, 0.18)');
	gl.addColorStop(1, colourful ? `rgba(${GLOW[k]}, 0)` : 'rgba(255, 255, 255, 0)');
	ctx.fillStyle = gl;
	ctx.beginPath();
	ctx.arc(0, 8, 1.45 * W, 0, tau);
	ctx.fill();

	if (k === 0) {
		// ---- the classic ----
		fillP('M-74 8C-62 38-32 48 0 48S62 38 74 8Z', lin(0, 8, 0, 48, [[0, '#b3bacb'], [1, '#566077']]));
		fillE(0, 0, 98, 25, lin(0, -25, 0, 25, [[0, '#f7f9fc'], [0.5, '#c3cad8'], [1, '#8a93a8']]));
		strokeE(0, 0, 98, 25, white, 1, 0.45);
		fillE(-22, -11, 52, 5, white, 0.4);
		fillE(0, -13, 52, 9, c('#9aa3b8'));
		fillP('M-46 -9C-46 -40-24 -51 0 -51S46 -40 46 -9Q0 1 -46 -9Z', rad(-11, -38, 58, [[0, '#eefaff'], [0.35, '#8fd0ff'], [1, '#2f6fd0']]), 0.96);
		ctx.save();
		ctx.clip(pth('M-46 -9C-46 -40-24 -51 0 -51S46 -40 46 -9Q0 1 -46 -9Z'));
		drawAlienHead(ctx, c, 0);
		ctx.restore();
		strokeP('M-46 -9Q0 1 46 -9', white, 1, 0.45);
		fillE(-17, -37, 13, 6, white, 0.8, -24);
		fillE(21, -27, 6, 2.6, white, 0.35, 30);
		// five lights, alternating red and blue, blinking in turn
		const xs = [-62, -31, 0, 31, 62];
		const ys = [3, 10, 13, 10, 3];
		xs.forEach((x, i) => {
			const red = i % 2 === 0;
			const b = 0.3 + 0.7 * Math.max(0, Math.sin(t * 4.4 + phase + (red ? 0 : Math.PI)));
			const col = red ? '#ff4d5e' : '#4da3ff';
			dotC(x, ys[i], 10, c(col), 0.1 + 0.28 * b);
			dotC(x, ys[i], 4.6, c(col), 0.45 + 0.55 * b);
		});
	} else if (k === 1) {
		// ---- the lander ----
		const legs = 'M-32 30L-58 74M0 32V74M32 30L58 74';
		strokeP(legs, c('#5b6680'), 7.4);
		strokeP(legs, c('#b9c3d4'), 5.4);
		strokeP('M-33.2 30L-59.2 74M-1.3 32V74M30.8 30L56.8 74', c('#f4f7fb'), 1.5, 0.9);
		[-58, 0, 58].forEach((x, i) => {
			const b = 0.5 + 0.5 * Math.sin(t * 3.2 + phase + i * 2.1);
			dotC(x, 74, 12, c('#ff6b6b'), 0.1 + 0.14 * b);
			dotC(x, 74, 9, rad(x - 3, 71, 12, [[0, '#ffffff'], [0.5, '#c3ccdb'], [1, '#6c778e']]));
			dotC(x, 74, 5, c('#1d2736'));
			dotC(x, 74, 2, c('#ff6b6b'), 0.55 + 0.45 * b);
		});
		fillP('M-74 10C-62 36-28 42 0 42S62 36 74 10Z', lin(0, 10, 0, 42, [[0, '#1b7c82'], [1, '#0a3a47']]));
		const hull = 'M-102 4C-98 -14-52 -24 0 -24S98 -14 102 4C98 18 52 26 0 26S-98 18 -102 4Z';
		fillP(hull, lin(0, -24, 0, 26, [[0, '#8fe9d4'], [0.5, '#2fa597'], [1, '#0f5a66']]));
		strokeP('M-102 4C-98 -14-52 -24 0 -24S98 -14 102 4', white, 1, 0.5);
		fillE(-24, -14, 48, 4.5, white, 0.38);
		strokeP('M-88 3C-52 11 52 11 88 3', c('#0b3f48'), 2.2, 0.85);
		strokeP('M-72 13C-42 20 42 20 72 13', c('#0b3f48'), 2.2, 0.85);
		const ly = [6.5, 8.7, 9.8, 10.2, 9.8, 8.7, 6.5];
		for (let i = 0; i < 7; i++) {
			const b = 0.6 + 0.4 * Math.sin(t * 4 + phase - i * 0.7);
			dotC(-60 + i * 20, ly[i], 2.7, c('#ffd36a'), 0.55 + 0.45 * b);
		}
		fillE(0, -19, 48, 7.5, c('#0f6f77'));
		fillP('M-42 -20L-28 -50Q-26 -54-20 -54H20Q26 -54 28 -50L42 -20Q0 -11-42 -20Z', lin(-17, -54, 17, -17, [[0, '#fff3bf'], [0.45, '#ffbd45'], [1, '#e0701f']]));
		strokeP('M-10 -54L-15 -16M0 -54V-13M10 -54L15 -16', c('#8a4311'), 2, 0.8);
		strokeP('M-42 -20Q0 -11 42 -20', white, 1, 0.5);
		fillP('M-25 -58H25Q28 -58 28 -54H-28Q-28 -58 -25 -58Z', lin(0, -58, 0, -54, [[0, '#f4f7fb'], [0.5, '#b5bfd0'], [1, '#6c778e']]));
		if (detail > 0.2) fillE(-16, -43, 9, 3.6, white, 0.75, -58);
	} else if (k === 2) {
		// ---- the bubble ----
		const legs = 'M-42 28L-60 64M0 40V60M42 28L60 64';
		strokeP(legs, c('#7a5410'), 6.6);
		strokeP(legs, c('#f2c14e'), 4.6);
		strokeP('M-43 28L-61 64M-1 40V60M41 28L59 64', c('#fff3c0'), 1.4, 0.9);
		[[-60, 66], [0, 62], [60, 66]].forEach(([x, y]) => {
			dotC(x, y, 4.4, rad(x - 1.5, y - 1.5, 6, [[0, '#ffffff'], [0.5, '#ffe27a'], [1, '#e0a22a']]));
			ctx.strokeStyle = c('#9a6a14');
			ctx.lineWidth = 1;
			ell(x, y, 4.4, 4.4);
			ctx.stroke();
		});
		fillP('M-82 8C-72 40-34 48 0 48S72 40 82 8Z', lin(0, 8, 0, 48, [[0, '#5b36bd'], [1, '#26135f']]));
		fillE(0, 0, 102, 27, lin(0, -27, 0, 27, [[0, '#c8b4ff'], [0.5, '#7b52e0'], [1, '#3b2190']]));
		strokeE(0, 0, 102, 27, white, 1, 0.45);
		fillE(-24, -13, 52, 5, white, 0.38);
		// seven oval windows, a light running along them
		const wx = [-66, -44, -22, 0, 22, 44, 66];
		const wy = [5, 10, 13, 14, 13, 10, 5];
		const wr = [10, 6, 3, 0, -3, -6, -10];
		wx.forEach((x, i) => {
			const b = 0.65 + 0.35 * Math.sin(t * 3.4 + phase - i * 0.8);
			ell(x, wy[i], 6.4, 3.2, wr[i]);
			ctx.globalAlpha = 0.55 + 0.45 * b;
			ctx.fillStyle = c('#ffe97a');
			ctx.fill();
			ctx.globalAlpha = 1;
			ctx.strokeStyle = c('#8a6410');
			ctx.lineWidth = 0.8;
			ctx.stroke();
		});
		fillE(0, -14, 55, 9, c('#3b2190'));
		// the antennae
		strokeP('M-28 -52L-42 -86M28 -52L42 -86', c('#7a5410'), 5.4);
		strokeP('M-28 -52L-42 -86M28 -52L42 -86', c('#f2c14e'), 3.6);
		[-43, 43].forEach((x) => {
			dotC(x, -90, 10, c('#ffe27a'), 0.18 + 0.12 * Math.sin(t * 3 + phase + x));
			dotC(x, -90, 5.6, rad(x - 1.5, -91.5, 7, [[0, '#ffffff'], [0.5, '#ffe27a'], [1, '#e0a22a']]));
			ctx.strokeStyle = c('#9a6a14');
			ctx.lineWidth = 1;
			ell(x, -90, 5.6, 5.6);
			ctx.stroke();
		});
		// the bubble
		const bubble = 'M-49 -11C-53 -52-27 -66 0 -66S53 -52 49 -11Q0 2-49 -11Z';
		fillP(bubble, rad(-12, -50, 66, [[0, '#eafff7'], [0.4, '#6df0c0'], [1, '#139b82']]), 0.97);
		// the alien: head and torso, lime green with a dark outline
		const lime = rad(-4, -44, 34, [[0, '#e4ff7a'], [0.55, '#b8e82e'], [1, '#86bb12']]);
		ctx.strokeStyle = c('#2f4a0a');
		ctx.lineWidth = 1.3;
		// (no antennae on the alien's head: Supreo, 27 Nov 2026)
		ctx.fillStyle = lime;
		ctx.fill(pth('M-9 -22C-12 -17-14 -13-13 -11Q0 -7 13 -11C14 -13 12 -17 9 -22Z'));
		ctx.stroke(pth('M-9 -22C-12 -17-14 -13-13 -11Q0 -7 13 -11C14 -13 12 -17 9 -22Z'));
		ctx.fill(pth('M-21 -37C-21 -50-12 -54 0 -54S21 -50 21 -37C21 -27 11 -20 0 -20S-21 -27-21 -37Z'));
		ctx.stroke(pth('M-21 -37C-21 -50-12 -54 0 -54S21 -50 21 -37C21 -27 11 -20 0 -20S-21 -27-21 -37Z'));
		[[-9, -16], [9, 16]].forEach(([x, rot]) => {
			fillE(x, -37, 5.4, 7.2, c('#10190a'), 1, rot);
			if (detail > 0.15) {
				dotC(x - 1.8, -40.2, 2, white, 1);
				dotC(x + 1.8, -34, 0.95, white, 0.85);
			}
		});
		strokeP('M-3.8 -26.2Q0 -23.2 3.8 -26.2', c('#10190a'), 1.5);
		// the glass over it: the curved base, a faint veil, and the gloss
		strokeP('M-49 -11Q0 2 49 -11', white, 1, 0.5);
		fillP(bubble, white, 0.1);
		strokeP('M-38 -36Q-35 -54-18 -60', white, 3.2, 0.85);
		fillE(-10, -61, 3, 1.8, white, 0.8);
		fillE(32, -34, 6, 2.6, white, 0.3, 30);
	} else if (k === 5) {
			// ---- Dashing Dolly (27 Nov 2026, from Supreo's glyph: a cyclops saucer) ----
			// A light pink capsule head with one big eye, a deep pink bell hull with five ribs meeting at the top (gradient from the right,
			// lighter, to the left), a darker gradient rim, three mint feet that pulse in turn and two mint dots that twinkle. No alien.
			ctx.translate(-86, -100);
			[26, 144].forEach((x, i) => {
				const b = 0.5 + 0.5 * Math.sin(t * 5.1 + phase + i * 2.4);
				dotC(x, 48, 9, c('#5dcaa5'), 0.08 + 0.2 * b);
				dotC(x, 48, 4.5, c('#5dcaa5'), 0.65 + 0.35 * b);
				dotC(x, 48, 1.6, white, 0.4 + 0.5 * b);
			});
			fillP('M62 60V34Q62 14 86 14Q110 14 110 34V60Z', c('#f7bfd2'));
			const eb = 0.6 + 0.4 * Math.sin(t * 2.3 + phase);
			dotC(86, 36, 15, c('#9fe1cb'), 0.08 + 0.12 * eb);
			dotC(86, 36, 11, c('#ffffff'));
			dotC(86, 36, 8, c('#9fe1cb'), 0.7 + 0.3 * eb);
			dotC(86, 36, 4.5, c('#4b1528'));
			if (detail > 0.2) dotC(84.6, 34.4, 1.3, white, 0.9);
			fillP('M20 112C26 78 60 58 86 58C112 58 146 78 152 112Z', lin(152, 0, 20, 0, [[0, '#de5f8d'], [1, '#9a2d59']]));
			// the ribs spin round the hull's vertical axis (2 Dec 2026, Supreo's idea), while the head and its eye stay put, still staring at
			// the visitor: twelve ribs, each a meridian of the dome (so it swings from the middle toward the edge and round to the back as
			// the hull turns; only those on the front half are drawn, thinner and fainter toward the edge, where they are foreshortened)
			const turn = t * 0.9 + phase;
			ctx.strokeStyle = c('#fbeaf0');
			for (let i = 0; i < 12; i++) {
				const phi = turn + (i * Math.PI) / 6;
				const cz = Math.cos(phi); // how much it faces the viewer: 1 in the middle, 0 at the edge, negative at the back
				if (cz <= 0.02) continue;
				const sx = Math.sin(phi);
				ctx.globalAlpha = Math.min(1, cz * 2.2);
				ctx.lineWidth = 2.5 * (0.4 + 0.6 * cz);
				ctx.beginPath();
				DOLLY_HULL.forEach(([dx, y], j) => (j ? ctx.lineTo(86 + dx * sx, y) : ctx.moveTo(86 + dx * sx, y + 1)));
				ctx.stroke();
			}
			ctx.globalAlpha = 1;
			fillP('M12 112H160Q164 122 152 128H20Q8 122 12 112Z', lin(160, 0, 12, 0, [[0, '#9f3562'], [1, '#5e1b38']]));
			strokeP('M12 112H160', c('#fbeaf0'), 2.5);
			[[52, 141], [86, 146], [120, 141]].forEach(([x, y], i) => {
				const b = Math.max(0, Math.sin(t * 3.6 + phase - i * 1.5));
				dotC(x, y, 11, c('#5dcaa5'), 0.06 + 0.22 * b);
				dotC(x, y, 7, c('#1d9e75'));
				dotC(x, y, 2.6, c('#9fe1cb'), 0.45 + 0.55 * b);
			});
	} else {
		// ---- the mothership ----
		// the cylinder under it first (the hull hides its top)
		const pulse = 0.85 + 0.15 * Math.sin(t * 2.2 + phase);
		fillE(0, 62, 72, 24, c('#6fe6ff'), 0.12 * pulse);
		fillP('M-50 36V64A50 8.2 0 0 0 50 64V36Z', lin(-50, 0, 50, 0, [[0, '#157fae'], [0.3, '#6fe6ff'], [0.5, '#d9fdff'], [0.75, '#4fcdee'], [1, '#12739f']]));
		strokeP('M-50 64A50 8.2 0 0 0 50 64', c('#6fe6ff'), 6, 0.35 * pulse);
		strokeP('M-50 64A50 8.2 0 0 0 50 64', c('#e9ffff'), 2.4);
		ctx.globalAlpha = 0.4;
		ctx.fillStyle = white;
		ctx.fillRect(-32, 42, 4.6, 22);
		ctx.globalAlpha = 1;
		fillP('M-124 8C-110 24-84 34-62 38A62 11 0 0 0 62 38C84 34 110 24 124 8Z', lin(0, 8, 0, 49, [[0, '#5a647a'], [1, '#1b2030']]));
		strokeP('M-62 38A62 11 0 0 0 62 38', c('#9aa4b8'), 1.1);
		fillE(0, 0, 132, 21, lin(0, -21, 0, 21, [[0, '#cdd4e2'], [0.5, '#7d879c'], [1, '#3a4256']]));
		strokeE(0, 0, 132, 21, white, 1, 0.45);
		fillE(-30, -11, 70, 4.5, white, 0.38);
		// the dashes: laid on the rim's own ellipse at equal real distances, so toward the ends they shorten and bunch, as if going round
		// to the back
		const N = 13;
		const a0 = 0.1 * Math.PI;
		const a1 = 0.9 * Math.PI;
		for (let i = 0; i < N; i++) {
			const cc = a0 + ((a1 - a0) * i) / (N - 1);
			const h = ((a1 - a0) / (N - 1)) * 0.26;
			const b = 0.65 + 0.35 * Math.sin(t * 3 + phase - i * 0.6);
			ctx.beginPath();
			ctx.moveTo(127 * Math.cos(cc - h), 2 + 15 * Math.sin(cc - h));
			ctx.lineTo(127 * Math.cos(cc + h), 2 + 15 * Math.sin(cc + h));
			ctx.strokeStyle = c('#ff7a3a');
			ctx.lineWidth = 1.8 + 2.6 * Math.sin(cc);
			ctx.globalAlpha = 0.5 + 0.5 * b;
			ctx.stroke();
			ctx.globalAlpha = 1;
		}
		fillE(0, -14, 78, 10, c('#2a3144'));
		fillP('M-76 -14L-58 -44Q-54 -50-46 -50H46Q54 -50 58 -44L76 -14Q0 -2-76 -14Z', lin(0, -50, 0, -14, [[0, '#e3e8f2'], [0.5, '#8f99ad'], [1, '#454e63']]));
		strokeP('M-76 -14Q0 -2 76 -14', white, 1, 0.45);
		fillE(0, -50, 46, 5, c('#eef2f8'), 0.8);
		fillE(-22, -42, 14, 3, white, 0.5, -8);
		// five small round windows, widely spaced
		const px = [-52, -26, 0, 26, 52];
		const py = [-24, -23, -22.2, -23, -24];
		px.forEach((x, i) => {
			dotC(x, py[i], 4.2, rad(x - 1.6, py[i] - 1.6, 6.5, [[0, '#ffffff'], [0.5, '#ffe9b0'], [1, '#e0a64a']]));
			ctx.strokeStyle = c('#2a3144');
			ctx.lineWidth = 1.4;
			ell(x, py[i], 4.2, 4.2);
			ctx.stroke();
		});
	}
	ctx.restore();
}
