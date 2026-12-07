// The drawing of the Fireworks' paper lanterns (24 Nov 2026), kept apart so that the theme and the private comparison page
// (src/pages/preview/lantern-lab.astro, never published) draw the very same thing.
//
// Two kinds, after Supreo's notes: 0 the typical round paper lantern (a barrel of glowing paper with ribs and an open bottom, a
// flame inside that flickers gently), 1 the special Diwali lantern, an akash kandil (a faceted star-diamond of coloured paper
// panels with a pointed top and a tail of streamers, lit from inside). Everything is drawn in units where half the lantern's
// width is 1 and its middle is at the origin, so it can be scaled to any size. With colour off it is drawn in warm greys.

export interface LanternLook {
	paper: [string, string, string]; // the middle of the paper (lit), the middle tone, the edge (darker)
	rim: string;
	glow: string; // r, g, b of the glow
}

/** Three warm colourings for the round lantern (the Moon Ball): golden amber, orange, pale golden yellow (a fourth, coral pink, was dropped on 7 Dec 2026, at Supreo's word: not too many colours). */
export const LANTERN_LOOKS: LanternLook[] = [
	{ paper: ['#fff0b8', '#ffb347', '#e2682b'], rim: '#a94a1f', glow: '255, 170, 70' },
	{ paper: ['#ffe2b0', '#ff9a52', '#d8532f'], rim: '#9a3a22', glow: '255, 140, 70' },
	{ paper: ['#fff4c4', '#ffcf5c', '#e8902e'], rim: '#a8661f', glow: '255, 195, 80' },
];
const GREY_LOOK: LanternLook = { paper: ['#fffaf0', '#e6e0d4', '#a9a496'], rim: '#76726a', glow: '255, 240, 215' };

/**
 * The colourways of the Akash Kandil (kind 1, new design of 7 Dec 2026): a, b the two diamonds, tri the paler shade of the two triangles
 * between them (they are translucent, so the flame shows through), warm and cool the stripes of the cap and the collar, and the
 * four frills. Three are kept (7 Dec 2026, Supreo: not too many colours): his yellow and orange drawing, pink and gold, and teal and lime. Each lantern takes one at random as it is made.
 */
interface Kandil2Colours {
	a: string;
	b: string;
	tri: string;
	warm: string;
	cool: string;
	frills: [string, string, string, string];
}
export const KANDIL2: Kandil2Colours[] = [
	{ a: '#fd7e0b', b: '#fdcc09', tri: '#fff1cf', warm: '#fd7e0b', cool: '#8fd3ec', frills: ['#f03c2e', '#fd9416', '#fece0b', '#6fc4e3'] },
	{ a: '#ee3b83', b: '#ffb81f', tri: '#ffe3ef', warm: '#ffb81f', cool: '#7fd8d0', frills: ['#ee3b83', '#ff8a3d', '#ffd23d', '#59c9c0'] },
	{ a: '#12b3a0', b: '#b9e21f', tri: '#e4fff1', warm: '#b9e21f', cool: '#ff9a3d', frills: ['#12b3a0', '#b9e21f', '#ffd23d', '#ff7a3d'] },
];
const KANDIL2_GREY: Kandil2Colours = { a: '#e8e2d6', b: '#cfc9bc', tri: '#f5f0e6', warm: '#d9d3c6', cool: '#bdb7ab', frills: ['#cfc9bc', '#e4ded2', '#b9b4a8', '#d9d3c6'] };

export const lanternGlow = (kind: number, tint: number, colourful: boolean): string => {
	if (!colourful) return GREY_LOOK.glow;
	return kind === 1 ? '255, 175, 90' : kind === 2 ? '255, 155, 60' : LANTERN_LOOKS[tint % LANTERN_LOOKS.length].glow;
};

const dark = (hex: string, k = 0.75): string => {
	const n = parseInt(hex.slice(1), 16);
	const c = (v: number) => Math.round(Math.max(0, Math.min(255, v * k)));
	return `rgb(${c((n >> 16) & 255)}, ${c((n >> 8) & 255)}, ${c(n & 255)})`;
};

/** Whether a given sky lantern is drawn mirrored left to right (about half are; it depends only on its phase). */
export const skyMirror = (phase: number): boolean => {
	const mx = Math.sin(phase * 12.9898) * 43758.5453;
	return mx - Math.floor(mx) > 0.5;
};

/**
 * Draws one lantern. kind: 0 round (the Moon Ball), 1 the Diwali lantern (the Akash Kandil, new design of 7 Dec 2026), 2 the sky lantern (Khom Loi). flick 0 to 1: how bright the flame is this moment (it changes gently). t is the
 * time (the streamers sway), phase differs per lantern. detail 0 to 1: how much of the small detail to draw (ribs, stitching).
 */
export function drawLantern(ctx: CanvasRenderingContext2D, kind: number, tint: number, flick: number, t: number, phase: number, colourful: boolean, detail: number): void {
	const tau = Math.PI * 2;
	const line = 0.05;
	const glowRgb = lanternGlow(kind, tint, colourful);
	// the glow round it: it breathes with the flame
	ctx.save();
	ctx.globalCompositeOperation = 'lighter';
	const gb = kind === 2 ? 0.75 : 1; // the sky lantern's halo outside it: 1.5 (more glow) then halved to 0.75 at Supreo's word (25 Nov 2026); the glow on its paper and flame stays strong
	const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, kind === 2 ? 3.3 : 2.6);
	gr.addColorStop(0, `rgba(${glowRgb}, ${Math.min(0.95, (0.2 + 0.36 * flick) * gb)})`);
	gr.addColorStop(0.4, `rgba(${glowRgb}, ${Math.min(0.6, (0.06 + 0.12 * flick) * gb)})`);
	gr.addColorStop(1, `rgba(${glowRgb}, 0)`);
	ctx.fillStyle = gr;
	ctx.beginPath();
	ctx.arc(0, 0, kind === 2 ? 3.3 : 2.6, 0, tau);
	ctx.fill();
	ctx.restore();

	// the flame: a small bright teardrop that flickers a good deal (it flares, shrinks and leans), with a glow round it
	const flame = (fx: number, fy: number, size: number, k: number) => {
		const fh = (0.1 + 0.2 * flick) * size;
		const lean = (Math.sin(t * 9 + phase) * 0.05 + (flick - 0.5) * 0.08) * size;
		ctx.save();
		ctx.globalCompositeOperation = 'lighter';
		const fg = ctx.createRadialGradient(fx, fy - 0.06, 0, fx, fy - 0.06, 0.55 * size);
		fg.addColorStop(0, `rgba(255, 250, 220, ${0.9 * k})`);
		fg.addColorStop(0.5, `rgba(${glowRgb}, ${0.4 * k})`);
		fg.addColorStop(1, `rgba(${glowRgb}, 0)`);
		ctx.fillStyle = fg;
		ctx.beginPath();
		ctx.arc(fx, fy - 0.06, 0.55 * size, 0, tau);
		ctx.fill();
		ctx.restore();
		ctx.fillStyle = 'rgba(255, 248, 215, 0.95)';
		ctx.beginPath();
		ctx.moveTo(fx + lean, fy - fh);
		ctx.quadraticCurveTo(fx + 0.08 * size, fy - fh * 0.3, fx, fy + 0.03);
		ctx.quadraticCurveTo(fx - 0.08 * size, fy - fh * 0.3, fx + lean, fy - fh);
		ctx.fill();
	};

	if (kind === 0) {
		const L = colourful ? LANTERN_LOOKS[tint % LANTERN_LOOKS.length] : GREY_LOOK;
		// the body: a barrel, narrower at the top and bottom, taller than wide
		const body = () => {
			ctx.beginPath();
			ctx.moveTo(-0.62, -0.78);
			ctx.bezierCurveTo(-1.08, -0.4, -1.08, 0.4, -0.7, 0.8);
			ctx.lineTo(0.7, 0.8);
			ctx.bezierCurveTo(1.08, 0.4, 1.08, -0.4, 0.62, -0.78);
			ctx.closePath();
		};
		body();
		// the paper glows brightest near the flame (low in the middle) and is darker at the sides and the top
		const pg = ctx.createRadialGradient(0, 0.35, 0.05, 0, 0.2, 1.15);
		const k = 0.64 + 0.36 * flick;
		pg.addColorStop(0, L.paper[0]);
		pg.addColorStop(0.45, L.paper[1]);
		pg.addColorStop(1, L.paper[2]);
		ctx.globalAlpha = 0.97 * k;
		ctx.fillStyle = pg;
		ctx.fill();
		ctx.globalAlpha = 1;
		ctx.lineWidth = line;
		ctx.strokeStyle = L.rim;
		ctx.lineJoin = 'round';
		body();
		ctx.stroke();
		// the ribs (thin dark curves down the paper), when it is big enough to see them
		if (detail > 0.35) {
			ctx.save();
			body();
			ctx.clip();
			ctx.strokeStyle = 'rgba(120, 55, 20, 0.28)';
			ctx.lineWidth = 0.03;
			for (const rx of [-0.62, -0.3, 0, 0.3, 0.62]) {
				ctx.beginPath();
				ctx.moveTo(rx * 0.6, -0.8);
				ctx.quadraticCurveTo(rx * 1.5, 0, rx * 0.7, 0.82);
				ctx.stroke();
			}
			ctx.restore();
		}
		// the top cap and the open bottom with the flame inside
		ctx.beginPath();
		ctx.ellipse(0, -0.78, 0.62, 0.12, 0, 0, tau);
		ctx.fillStyle = L.rim;
		ctx.fill();
		ctx.beginPath();
		ctx.ellipse(0, 0.8, 0.7, 0.13, 0, 0, tau);
		ctx.fillStyle = dark(L.paper[2], 0.5);
		ctx.fill();
		ctx.lineWidth = line;
		ctx.strokeStyle = L.rim;
		ctx.stroke();
		flame(0, 0.8, 1, k);
	} else if (kind === 2) {
		// the sky lantern, drawn exactly as Supreo drew and approved it (25 Nov 2026): the outline is his MS Paint sketch traced
		// (a squeezed oval at the bottom; wide curved sides, the left taller than the right; one very gentle curve across the top),
		// the fill is a radial gradient whose colours were sampled from his sliver (dark brown-red at the top, orange in the middle,
		// bright yellow at the opening), the rim of the opening is slim and uneven (a lighter brown below, a darker one above), and
		// the flame is larger and heavily blurred. No outline, no ribs. It is the only shape of this kind, and half of them are
		// mirrored left to right. The drawing is in its own coordinates (about 130 by 155), scaled into the lantern's units.
		const k = 0.64 + 0.36 * flick;
const mirror = skyMirror(phase);
		const g = (hex: string) => {
			if (colourful) return hex;
			const n = parseInt(hex.slice(1), 16);
			const y = Math.round(0.3 * ((n >> 16) & 255) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255));
			const v = Math.min(255, Math.round(70 + y * 0.72));
			return `rgb(${v}, ${v}, ${Math.max(0, v - 6)})`;
		};
		ctx.save();
		ctx.scale((mirror ? -1 : 1) / 65, 1 / 65);
		ctx.translate(-98, -92);
		const body = () => {
			ctx.beginPath();
			ctx.moveTo(55, 15);
			ctx.bezierCurveTo(36, 50, 30, 110, 40, 148);
			ctx.bezierCurveTo(62, 165, 98, 174, 122, 166);
			ctx.bezierCurveTo(140, 140, 168, 105, 162, 58);
			ctx.bezierCurveTo(135, 38, 95, 24, 55, 15);
			ctx.closePath();
		};
		const pg = ctx.createRadialGradient(82, 162, 0, 82, 162, 150);
		const stops: [number, string][] = [[0, '#F9F52E'], [0.05, '#F7E927'], [0.11, '#F8D32B'], [0.18, '#F5BB24'], [0.24, '#F7AA25'], [0.29, '#F49823'], [0.34, '#E68120'], [0.39, '#D16C1C'], [0.45, '#C05B18'], [0.5, '#AB4A11'], [0.6, '#984012'], [0.75, '#85320F'], [0.9, '#772C0D'], [1, '#66250C']];
		for (const [o, c] of stops) pg.addColorStop(o, g(c));
		body();
		ctx.globalAlpha = 1; // opaque, so the colours are the ones sampled; the flicker works on the light near the flame
		ctx.fillStyle = pg;
		ctx.fill();
		ctx.globalAlpha = 1;
		ctx.save();
		ctx.globalCompositeOperation = 'lighter';
		const lift = ctx.createRadialGradient(82, 150, 0, 82, 150, 90);
		lift.addColorStop(0, `rgba(255, 190, 70, ${0.2 + 0.34 * flick})`);
		lift.addColorStop(1, 'rgba(255, 190, 70, 0)');
		ctx.fillStyle = lift;
		body();
		ctx.fill();
		ctx.restore();
		// the opening: a squeezed oval in shadow (25 Nov 2026). As on the round lantern, whose opening is dark so that the flame stands
		// out, but muted to about half its strength (Supreo's choice): a warm brown halfway between the round lantern's dark
		// opening (#713415) and the lit orange of the paper round it, not a darkened yellow (which goes grey)
		const og = ctx.createRadialGradient(81, 157, 0, 81, 157, 42);
		og.addColorStop(0, g('#B8691F'));
		og.addColorStop(0.6, g('#A25A1B'));
		og.addColorStop(1, g('#86441A'));
		ctx.beginPath();
		ctx.moveTo(40, 148);
		ctx.bezierCurveTo(62, 165, 98, 174, 122, 166);
		ctx.bezierCurveTo(100, 152, 62, 140, 40, 148);
		ctx.closePath();
		ctx.fillStyle = og;
		ctx.fill();
		// the rim: slim and uneven; the thicker lower edge is the lighter brown, the thinner upper edge the darker
		ctx.fillStyle = g('#8C4721');
		ctx.beginPath();
		ctx.moveTo(40, 148);
		ctx.bezierCurveTo(62, 165, 98, 174, 122, 166);
		ctx.lineTo(119.4, 165.6);
		ctx.bezierCurveTo(98, 171.6, 63, 161, 43.5, 148.2);
		ctx.closePath();
		ctx.fill();
		ctx.fillStyle = g('#5C2510');
		ctx.beginPath();
		ctx.moveTo(122, 166);
		ctx.bezierCurveTo(100, 152, 62, 140, 40, 148);
		ctx.lineTo(43.5, 148.2);
		ctx.bezierCurveTo(63, 142, 100, 153.4, 119.4, 165.6);
		ctx.closePath();
		ctx.fill();
		// the flame: bigger, and blurred into a soft glow (a faint wide glow and four stacked teardrops, each fainter and wider);
		// it flares and leans a little with the flicker
		const fs2 = 0.86 + 0.3 * flick;
		const lean = (Math.sin(t * 9 + phase) * 3 + (flick - 0.5) * 5);
		const fgl = ctx.createRadialGradient(82, 148, 0, 82, 148, 42);
		fgl.addColorStop(0, `rgba(255, 253, 240, ${0.95 * k})`);
		fgl.addColorStop(0.35, `rgba(255, 240, 160, ${0.6 * k})`);
		fgl.addColorStop(1, 'rgba(255, 210, 74, 0)');
		ctx.fillStyle = fgl;
		ctx.beginPath();
		ctx.ellipse(82, 148, 42, 36, 0, 0, tau);
		ctx.fill();
		ctx.fillStyle = '#fff6c8';
		for (const [hw, top, al] of [[12, 30, 0.18], [10, 27, 0.2], [8, 24, 0.28], [6, 20, 0.5]] as [number, number, number][]) {
			ctx.globalAlpha = al * (0.7 + 0.3 * k);
			ctx.beginPath();
			ctx.moveTo(82 + lean, 158 - top * fs2);
			ctx.quadraticCurveTo(82 + hw * 1.0, 142, 82, 158);
			ctx.quadraticCurveTo(82 - hw * 1.0, 142, 82 + lean, 158 - top * fs2);
			ctx.fill();
		}
		ctx.globalAlpha = 1;
		ctx.restore();
	} else {
		// the Akash Kandil (new design, 7 Dec 2026, replacing the first one, which is kept in the private lantern lab page only), traced from Supreo's clean drawing: a striped cap and collar, a hexagon of two diamonds with
		// two paler triangles between them, a thick red frame, and four paper frills that sway. The panels are translucent, so the flame
		// flickers through them (and a lantern behind shows through a lantern in front). Origin: the middle of the hexagon; the
		// hexagon is 2 wide; the whole is drawn at 0.9 so that it weighs about the same as the other kinds.
		const P = colourful ? KANDIL2[tint % KANDIL2.length] : KANDIL2_GREY;
		const k = 0.68 + 0.32 * flick;
		const RED = colourful ? '#e3231b' : '#8a857b';
		ctx.save();
		ctx.scale(0.9, 0.9);
		ctx.lineJoin = 'round';
		// the frills first (they hang behind the collar): paper ribbons cut square at the bottom, swaying like the streamers of the first
		// Diwali lantern (Supreo liked that sway, 7 Dec 2026): a curve whose two middle points and whose end swing from side to side
		const sw = (i: number) => Math.sin(t * 1.3 + phase + i * 1.7);
		const frill = (cx: number, len: number, bend: number, col: string, i: number) => {
			const hw = 0.085;
			const y0 = 1.1;
			const c1x = cx + sw(i) * 0.3;
			const c2x = cx + bend * 0.5 - sw(i + 1) * 0.3;
			const ex = cx + bend + sw(i + 2) * 0.34;
			const at = (u: number): [number, number] => {
				const v = 1 - u;
				return [v * v * v * cx + 3 * v * v * u * c1x + 3 * v * u * u * c2x + u * u * u * ex, y0 + len * (3 * v * v * u * 0.3 + 3 * v * u * u * 0.65 + u * u * u)];
			};
			const n = 14;
			ctx.beginPath();
			for (let j = 0; j <= n; j++) {
				const [x, y] = at(j / n);
				if (j) ctx.lineTo(x - hw, y);
				else ctx.moveTo(x - hw, y);
			}
			for (let j = n; j >= 0; j--) {
				const [x, y] = at(j / n);
				ctx.lineTo(x + hw, y);
			}
			ctx.closePath();
			ctx.fillStyle = col;
			ctx.globalAlpha = 0.88 * k + 0.06;
			ctx.fill();
			ctx.globalAlpha = 1;
		};
		frill(-0.45, 2.1, -0.22, P.frills[0], 0);
		frill(-0.165, 2.13, -0.08, P.frills[1], 1);
		frill(0.12, 2.26, 0, P.frills[2], 2);
		frill(0.405, 2.08, 0.22, P.frills[3], 3);
		// the translucent panels
		const hx = 0.59;
		const topY = -0.7;
		const botY = 0.71;
		const poly = (pts: [number, number][], col: string, alpha: number) => {
			ctx.beginPath();
			pts.forEach(([x, y], j) => (j ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
			ctx.closePath();
			ctx.fillStyle = col;
			ctx.globalAlpha = alpha;
			ctx.fill();
			ctx.globalAlpha = 1;
		};
		poly([[-hx, topY], [0, 0], [-hx, botY], [-1, 0]], P.a, 0.58 + 0.2 * k);
		poly([[hx, topY], [0, 0], [hx, botY], [1, 0]], P.b, 0.58 + 0.2 * k);
		poly([[-hx, topY], [hx, topY], [0, 0]], P.tri, 0.4 + 0.3 * k);
		poly([[-hx, botY], [hx, botY], [0, 0]], P.tri, 0.4 + 0.3 * k);
		// the frame (slimmer, 7 Dec 2026, at Supreo's word): the six sides of the hexagon alternate red and the dark brown of the first
		// Diwali lantern; inside, only the two diagonals (a slim red cross), so the outline is one line, not two
		const BROWN = colourful ? '#5a2314' : '#5f5b53';
		const hexPts: [number, number][] = [[-hx, topY], [hx, topY], [1, 0], [hx, botY], [-hx, botY], [-1, 0]];
		ctx.lineCap = 'round';
		ctx.globalAlpha = 0.95;
		ctx.lineWidth = 0.034;
		for (let i = 0; i < 6; i++) {
			const p = hexPts[i];
			const q = hexPts[(i + 1) % 6];
			ctx.strokeStyle = i % 2 === 0 ? RED : BROWN;
			ctx.beginPath();
			ctx.moveTo(p[0], p[1]);
			ctx.lineTo(q[0], q[1]);
			ctx.stroke();
		}
		ctx.strokeStyle = RED;
		ctx.lineWidth = 0.03;
		ctx.beginPath();
		ctx.moveTo(-hx, topY);
		ctx.lineTo(hx, botY);
		ctx.moveTo(hx, topY);
		ctx.lineTo(-hx, botY);
		ctx.stroke();
		ctx.lineCap = 'butt';
		ctx.globalAlpha = 1;
		// the cap and the collar: a red frame round two stripes each
		const band = (y0: number, y1: number, stripes: [number, number, string][]) => {
			ctx.fillStyle = RED;
			ctx.globalAlpha = 0.96;
			ctx.fillRect(-hx, y0, 2 * hx, y1 - y0);
			for (const [ya, yb, col] of stripes) {
				ctx.fillStyle = col;
				ctx.globalAlpha = 0.9 * k + 0.08;
				ctx.fillRect(-hx + 0.055, ya, 2 * hx - 0.11, yb - ya);
			}
			ctx.globalAlpha = 1;
		};
		band(-1.108, topY, [[-1.049, -0.917, P.warm], [-0.879, -0.76, P.cool]]);
		band(0.712, 1.132, [[0.774, 0.889, P.cool], [0.93, 1.076, P.warm]]);
		// the flame inside, seen through the panels, and a warm light round it
		flame(0, 0.42, 1.15, k);
		ctx.save();
		ctx.globalCompositeOperation = 'lighter';
		const lg = ctx.createRadialGradient(0, 0.1, 0, 0, 0.1, 0.95);
		lg.addColorStop(0, `rgba(255, 244, 205, ${0.62 * k})`);
		lg.addColorStop(1, 'rgba(255, 175, 90, 0)');
		ctx.fillStyle = lg;
		ctx.beginPath();
		ctx.arc(0, 0.1, 0.95, 0, tau);
		ctx.fill();
		ctx.restore();
		ctx.restore();
	}
}
