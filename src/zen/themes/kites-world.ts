// Kites from around the world (25 Dec 2026), for January's theme: what the visiting kites look like, and the small plane
// that flies the New Year banner. Drawn from descriptions, as simple shapes in the manner of the patangs (see kites.ts).
import sigmarOne from '@fontsource/sigmar-one/files/sigmar-one-latin-400-normal.woff2?url';

type Colour = (hex: string) => string;
/** The air about a kite, for what hangs loose on it: the time, and which way and how hard it is blown (about -1 to 1). Left out when nothing should move. */
type Air = { t: number; lean: number };

/** Draws something hung from (x, y): it swings from there, downwind and to and fro. reach is how far, in radians. */
const hung = (ctx: CanvasRenderingContext2D, x: number, y: number, air: Air | undefined, phase: number, reach: number, draw: () => void) => {
	ctx.save();
	ctx.translate(x, y);
	if (air) ctx.rotate(-(air.lean + Math.sin(air.t * 2.4 + phase) * 0.7) * reach);
	ctx.translate(-x, -y);
	draw();
	ctx.restore();
};

const SPAR = 'rgba(46, 28, 18, 0.85)';

const shape = (ctx: CanvasRenderingContext2D, fill: string, d: string) => {
	ctx.fillStyle = fill;
	ctx.fill(new Path2D(d), 'evenodd');
};
const lines = (ctx: CanvasRenderingContext2D, colour: string, width: number, d: string) => {
	ctx.strokeStyle = colour;
	ctx.lineWidth = width;
	ctx.stroke(new Path2D(d));
};
const dot = (ctx: CanvasRenderingContext2D, fill: string, x: number, y: number, r: number) => {
	ctx.fillStyle = fill;
	ctx.beginPath();
	ctx.arc(x, y, r, 0, Math.PI * 2);
	ctx.fill();
};
const CHULA = 'M0 -66L10 -24Q34 -22 52 -2Q36 16 15 19Q30 40 31 66Q18 46 0 47Q-18 46 -31 66Q-30 40 -15 19Q-36 16 -51 -2Q-34 -22 -10 -24Z';

/** A small painted flower: six petals round a heart. */
const flower = (ctx: CanvasRenderingContext2D, petal: string, heart: string, x: number, y: number, r: number) => {
	for (let i = 0; i < 6; i++) dot(ctx, petal, x + Math.cos((i / 6) * Math.PI * 2) * r, y + Math.sin((i / 6) * Math.PI * 2) * r, r * 0.62);
	dot(ctx, heart, x, y, r * 0.55);
};

/** In the order they arrive. Each is drawn about (0, 0) in a box whose half-height is 66. */
export const VISITORS: { name: string; country: string; scale: number; draw: (ctx: CanvasRenderingContext2D, c: Colour, air?: Air) => void }[] = [
	{
		name: 'Rokkaku',
		country: 'Japan',
		scale: 1,
		draw(ctx, c) {
			shape(ctx, c('#c8362f'), 'M0 -66L46 -40V34L0 66L-46 34V-40Z');
			dot(ctx, c('#f3f0e6'), 0, 0, 27);
			dot(ctx, c('#2b2b33'), 0, 0, 14);
			lines(ctx, SPAR, 2, 'M0 -66V66M-46 -40H46M-46 34H46');
		},
	},
	{
		name: 'Tukkal',
		country: 'Pakistan and Punjab',
		scale: 1.15,
		draw(ctx, c, air) {
			// after Supreo's picture: a black pointed head, two broad yellow wings, a red-tipped fork and a black tassel
			const outline = 'M0 -66Q3 -44 18 -31C40 -38 68 -24 72 0Q62 24 28 30Q46 36 64 36Q52 58 0 58Q-52 58 -64 36Q-46 36 -28 30Q-62 24 -72 0C-68 -24 -40 -38 -18 -31Q-3 -44 0 -66Z';
			shape(ctx, c('#f4c81e'), outline);
			ctx.save();
			ctx.clip(new Path2D(outline));
			shape(ctx, c('#1d1b1e'), 'M0 -68L20 -31Q4 -27 0 -15Q-4 -27 -20 -31Z');
			for (const d of [-1, 1]) shape(ctx, c('#b9252f'), `M${d * 44} 30L${d * 70} 30V46L${d * 45} 54Z`);
			shape(ctx, c('#1d1b1e'), 'M-10 62L0 50L10 62Z');
			ctx.restore();
			lines(ctx, c('#8a5a1c'), 1.6, 'M0 -66V58M-18 -31L28 30M18 -31L-28 30M44 -28V26M-44 -28V26');
			for (const [x, y] of [[-18, -31], [18, -31], [-28, 30], [28, 30]]) dot(ctx, c('#1d1b1e'), x, y, 3);
			dot(ctx, c('#c8262c'), 0, 0, 14);
			// the tassel, hanging loose
			hung(ctx, 0, 58, air, 0, 0.45, () => lines(ctx, c('#6b6470'), 1.6, 'M0 58L-9 84M0 58L-4.5 87M0 58V89M0 58L4.5 87M0 58L9 84'));
			dot(ctx, c('#1d1b1e'), 0, 60, 3);
		},
	},
	// from Bangladesh, after Supreo's picture; "ghuri" is simply the Bengali word for a kite
	{
		name: 'Ghuri',
		country: 'Bangladesh',
		scale: 1.05,
		draw(ctx, c, air) {
			// two wavy streamers hanging from the side corners, starting at the cross-spar and just inside the tips; held at the
			// top, they swing wider toward their ends, lean downwind and each keeps its own beat
			for (const d of [-1, 1]) {
				const at = (dx: number, y: number) => {
					const free = (y + 8) / 70; // 0 where it is tied, 1 at its end
					const swing = air ? (air.lean * 11 + Math.sin(air.t * 2.4 - y * 0.06 + d * 1.3) * 5) * free : 0;
					return `${(d * 50 + dx + swing).toFixed(1)} ${y}`;
				};
				shape(ctx, c('#4fc9a4'), `M${at(-7, -8)}Q${at(-1, 0)} ${at(-7, 10)}Q${at(-1, 22)} ${at(-7, 33)}Q${at(-1, 45)} ${at(-7, 62)}L${at(-3, 55)}L${at(0, 63)}L${at(3, 55)}L${at(7, 62)}Q${at(1, 45)} ${at(7, 33)}Q${at(1, 22)} ${at(7, 10)}Q${at(1, 0)} ${at(7, -8)}Z`);
			}
			shape(ctx, c('#e8405e'), 'M-58 -8H58L0 44Z');
			shape(ctx, c('#5b2296'), 'M0 -62Q34 -42 58 -8H-58Q-34 -42 0 -62Z');
			shape(ctx, c('#6a2bb0'), 'M0 33C12 40 17 48 16 58C15 68 4 68 0 63C-4 68 -15 68 -16 58C-17 48 -12 40 0 33Z'); // the heart of a tail
			lines(ctx, SPAR, 1.8, 'M0 -62V54M-58 -8H58');
		},
	},
	{
		name: 'Shayan (swallow kite)',
		country: 'China',
		scale: 1.3,
		draw(ctx, c) {
			// after Supreo's picture: a swallow's shape (a head, two rounded wings, a scissor tail) painted with goldfish
			const head = 'M-7 -38V-60Q-7 -66 0 -66Q7 -66 7 -60V-38Z';
			const wings = 'M-50 -40Q0 -34 50 -40C64 -40 64 -14 52 -12Q28 -8 0 -12Q-28 -8 -52 -12C-64 -14 -64 -40 -50 -40Z';
			const tail = 'M-9 -14H9L25 14L29 34L39 66L17 42L0 8L-17 42L-39 66L-29 34L-25 14Z';
			for (const part of [head, tail, wings]) shape(ctx, c('#e4573d'), part);
			// head: a black cap, a white face and two bright eyes
			shape(ctx, c('#1f1d22'), head);
			dot(ctx, c('#f3f0e6'), 0, -46, 4.5);
			for (const x of [-3.2, 3.2]) dot(ctx, c('#f4c81e'), x, -55, 2.4);
			// leaves and water behind the fish, then the blue of the tail feathers
			ctx.save();
			ctx.clip(new Path2D(wings));
			for (const x of [-48, -18, 18, 48]) shape(ctx, c('#3f9b5a'), `M${x - 15} -20Q${x} -36 ${x + 15} -20Q${x} -6 ${x - 15} -20Z`);
			for (let x = -54; x <= 54; x += 9) lines(ctx, c('#f3a58c'), 1, `M${x} -10Q${x + 4} -15 ${x + 9} -11`);
			ctx.restore();
			// the goldfish: a red one in the middle, blue ones on the wings and the tail. Each is drawn head up, then turned.
			const fish = (x: number, y: number, r: number, turn: number, body: string, fin: string) => {
				ctx.save();
				ctx.translate(x, y);
				ctx.rotate(turn);
				// a flowing fan of a tail, with its fine rays
				shape(ctx, c(fin), `M0 ${1.8 * r}C${-0.4 * r} ${2.6 * r} ${-1.7 * r} ${2.3 * r} ${-1.5 * r} ${3.8 * r}Q${-0.7 * r} ${3 * r} 0 ${2.9 * r}Q${0.7 * r} ${3 * r} ${1.5 * r} ${3.8 * r}C${1.7 * r} ${2.3 * r} ${0.4 * r} ${2.6 * r} 0 ${1.8 * r}Z`);
				for (const e of [-1, 1]) lines(ctx, c('#cfe6f2'), 0.6, `M0 ${2.1 * r}Q${e * 0.6 * r} ${2.6 * r} ${e * 1.2 * r} ${3.3 * r}M0 ${2.2 * r}Q${e * 0.3 * r} ${2.6 * r} ${e * 0.6 * r} ${3 * r}`);
				// a tapering body covered in scales
				shape(ctx, c(body), `M0 ${-0.5 * r}C${1.3 * r} ${-0.5 * r} ${1.1 * r} ${1.2 * r} 0 ${2.3 * r}C${-1.1 * r} ${1.2 * r} ${-1.3 * r} ${-0.5 * r} 0 ${-0.5 * r}Z`);
				for (let row = 0; row < 4; row++) {
					const across = 3 - (row > 2 ? 1 : 0);
					for (let i = 0; i < across; i++) {
						const sx = (i - (across - 1) / 2) * 0.55 * r;
						lines(ctx, c('#f6dccb'), 0.55, `M${sx - 0.27 * r} ${(0.35 + row * 0.4) * r}q${0.27 * r} ${0.34 * r} ${0.54 * r} 0`);
					}
				}
				// the bulging eyes of a fancy goldfish
				for (const e of [-1, 1]) {
					dot(ctx, c(body), e * 0.95 * r, -0.15 * r, 0.62 * r);
					lines(ctx, c('#f3f0e6'), 0.6, `M${e * 0.95 * r + 0.48 * r} ${-0.15 * r}a${0.48 * r} ${0.48 * r} 0 1 0 ${-0.96 * r} 0a${0.48 * r} ${0.48 * r} 0 1 0 ${0.96 * r} 0`);
					dot(ctx, c('#f4c81e'), e * 0.95 * r, -0.15 * r, 0.33 * r);
					dot(ctx, c('#1f1d22'), e * 0.95 * r, -0.15 * r, 0.14 * r);
				}
				ctx.restore();
			};
			for (const d of [-1, 1]) {
				fish(d * 31, -36, 9.6, -d * 1.2, '#2e7fb8', '#3f9fd6');
				fish(d * 14, 4, 8.6, -d * 0.45, '#2e7fb8', '#3f9fd6');
				shape(ctx, c('#1f1d22'), `M${d * 39} 66L${d * 32} 50L${d * 30} 55Z`);
			}
			fish(0, -37, 10.5, 0, '#e4432f', '#ef7a55');
			for (const part of [head, tail, wings]) lines(ctx, c('#1f1d22'), 1.6, part);
		},
	},
	{
		name: 'Wau bulan',
		country: 'Malaysia',
		scale: 1.3,
		draw(ctx, c, air) {
			// after Supreo's chart of wau: a pointed wing, a narrow body and a crescent moon, painted all over
			const gold = c('#e6b04a');
			const wing = 'M-66 -30Q-36 -58 0 -52Q36 -58 66 -30Q36 0 0 -2Q-36 0 -66 -30Z';
			const body = 'M-7 -8C-5 8 -8 24 -15 40H15C8 24 5 8 7 -8Z';
			const moon = 'M-52 16C-40 32 -18 37 0 37C18 37 40 32 52 16C56 46 32 66 0 66C-32 66 -56 46 -52 16Z';
			// tassels at the wing tips, each swinging to its own beat
			for (const x of [-66, 66]) {
				hung(ctx, x, -30, air, x < 0 ? 0 : 1.9, 0.3, () => {
					lines(ctx, gold, 1.2, `M${x} -30V-6`);
					shape(ctx, c('#ee5a70'), `M${x} -8L${x + 5} 10H${x - 5}Z`);
					dot(ctx, gold, x, -8, 3);
				});
			}
			for (const part of [body, moon, wing]) shape(ctx, c('#3f1f45'), part);
			// the two painted windows of the wing
			for (const d of [-1, 1]) {
				const x = d * 31;
				const pane = `M${x - 23} -29Q${x} -48 ${x + 23} -29Q${x} -10 ${x - 23} -29Z`;
				shape(ctx, c('#5f9fd8'), pane);
				lines(ctx, gold, 2, pane);
				shape(ctx, c('#f6c9a0'), `M${x - 12} -29Q${x} -39 ${x + 12} -29Q${x} -19 ${x - 12} -29Z`);
				flower(ctx, c('#c8362f'), gold, x, -29, 3.4);
			}
			// flowers and leaves down the middle and round the moon
			for (const [x, y, r, fill] of [[0, -34, 4.6, '#c8362f'], [0, -12, 3.4, '#1f8f4e'], [0, 12, 3, '#ee5a70'], [0, 29, 3.4, '#1f8f4e'], [0, 51, 5, '#c8362f'], [-22, 49, 3.8, '#ee5a70'], [22, 49, 3.8, '#ee5a70'], [-39, 38, 3, '#1f8f4e'], [39, 38, 3, '#1f8f4e']] as const) flower(ctx, c(fill), gold, x, y, r);
			// gold edges, with a row of fine dots inside them
			for (const part of [body, moon, wing]) {
				lines(ctx, gold, 2.2, part);
				ctx.save();
				ctx.clip(new Path2D(part));
				ctx.setLineDash([0.1, 5.5]);
				ctx.lineCap = 'round';
				lines(ctx, c('#f3f0e6'), 8, part);
				lines(ctx, c('#3f1f45'), 3.6, part);
				ctx.setLineDash([]);
				lines(ctx, gold, 2, part);
				ctx.restore();
			}
			// the head, above the wing
			lines(ctx, gold, 2, 'M0 -68V-52');
			shape(ctx, c('#c8362f'), 'M0 -68L5 -60L0 -54L-5 -60Z');
			dot(ctx, gold, 0, -52, 4);
		},
	},
	{
		name: 'Bangpae yeon',
		country: 'Korea',
		scale: 0.95,
		draw(ctx, c) {
			// the round hole in the middle is real: the sky shows through it, with the spars crossing it
			shape(ctx, c('#f3f0e6'), 'M-44 -62H44V62H-44ZM-21 0a21 21 0 1 0 42 0a21 21 0 1 0 -42 0Z');
			shape(ctx, c('#2b56b8'), 'M-44 40H44V62H-44Z');
			dot(ctx, c('#c8362f'), 0, -42, 13);
			lines(ctx, c('#8a7a66'), 1.6, 'M0 -62V62M-44 -62L44 62M44 -62L-44 62');
		},
	},
	{
		name: 'Chula',
		country: 'Thailand',
		scale: 1.32,
		draw(ctx, c) {
			// after Supreo's picture: a long pointed head, two leaf-shaped wings and a forked tail
			shape(ctx, c('#e9e7df'), CHULA);
			// white paper with tiny prints, and bright discs where the bamboo crosses
			ctx.save();
			const paper = new Path2D(CHULA);
			ctx.clip(paper);
			for (let row = 0, y = -60; y < 66; row++, y += 8) for (let x = -52 + (row % 2) * 5; x < 54; x += 10) dot(ctx, c('#7d86a6'), x, y, 1.3);
			for (const [x, y, fill] of [[-11, -21, '#c8362f'], [0, -21, '#b9d3e6'], [11, -21, '#c8362f'], [-15, 19, '#d9a520'], [0, 19, '#c8362f'], [15, 19, '#d9a520']] as const) dot(ctx, c(fill), x, y, 5.5);
			ctx.restore();
			lines(ctx, c('#b59a6a'), 1.4, CHULA);
			lines(ctx, c('#8a6a3c'), 1.6, 'M0 -66V47M-51 -2Q0 -32 52 -2');
		},
	},
	{
		name: 'Barrilete',
		country: 'Guatemala',
		scale: 1.265,
		draw(ctx, c) {
			// a paper fringe all round, then rings of colour
			for (let i = 0; i < 32; i++) {
				const a = (i / 32) * Math.PI * 2;
				dot(ctx, c(i % 2 ? '#f9d423' : '#e2429c'), Math.cos(a) * 61, Math.sin(a) * 61, 7);
			}
			dot(ctx, c('#e2429c'), 0, 0, 61);
			dot(ctx, c('#f9d423'), 0, 0, 50);
			// red and blue triangles set into the yellow ring, pointing outwards
			const step = (Math.PI * 2) / 20;
			const at = (i: number, r: number) => `${(Math.cos(i * step) * r).toFixed(2)} ${(Math.sin(i * step) * r).toFixed(2)}`;
			for (let i = 0; i < 20; i++) shape(ctx, c(i % 2 ? '#2457c5' : '#d32a2a'), `M${at(i, 35)}L${at(i + 0.5, 50)}L${at(i + 1, 35)}Z`);
			dot(ctx, c('#14a9c6'), 0, 0, 36);
			dot(ctx, c('#c8362f'), 0, 0, 22);
			dot(ctx, c('#f3f0e6'), 0, 0, 9);
			lines(ctx, SPAR, 1.4, 'M0 -66V66M-66 0H66M-47 -47L47 47M47 -47L-47 47');
		},
	},
];

/** A visiting kite centred on (0, 0) with half-height s. */
export const drawVisitor = (ctx: CanvasRenderingContext2D, s: number, visitor: number, colour: Colour, air?: Air) => {
	const v = VISITORS[visitor];
	ctx.save();
	ctx.scale(s / 66, s / 66);
	v.draw(ctx, colour, air);
	ctx.restore();
};

export const BANNER = 'Happy New Year!';
const BANNER_FONT = '17px "Sigmar One", system-ui, sans-serif';

// the banner's lettering (Sigmar One, open font licence) is fetched only once the world kites are asked for
let fontAsked = false;
export const loadBannerFont = () => {
	if (fontAsked) return;
	fontAsked = true;
	new FontFace('Sigmar One', `url(${sigmarOne})`).load().then((face) => document.fonts.add(face), () => (fontAsked = false));
};
// each letter takes the next of these; all deep enough to read on the pale banner
const LETTER_COLOURS = ['#cf2a27', '#b85400', '#1f7a44', '#0f7c94', '#6a35a3', '#c2185b'];
const TOW = 26; // the lines between the tail and the banner
const PLANE = 68; // nose to tail
const PLANE_SIZE = 1.15; // the whole of it, plane and banner, drawn this much larger

/** How long the whole of it is, plane, tow lines and banner. */
export const planeLength = (ctx: CanvasRenderingContext2D) => {
	ctx.font = BANNER_FONT;
	return (PLANE + TOW + ctx.measureText(BANNER).width + 24) * PLANE_SIZE;
};

/** The plane, flying to the right with its nose at (x, y). With calm, nothing on it moves. */
export const drawPlane = (ctx: CanvasRenderingContext2D, x: number, y: number, t: number, calm: boolean, colour: Colour) => {
	ctx.save();
	ctx.translate(x, y + (calm ? 0 : Math.sin(t * 1.3) * 3));
	ctx.scale(PLANE_SIZE, PLANE_SIZE);
	ctx.font = BANNER_FONT;
	const text = ctx.measureText(BANNER).width;
	const long = text + 24;
	const left = -PLANE - TOW - long;
	// the banner ripples more toward its free end
	const wave = (px: number) => (calm ? 0 : Math.sin(px * 0.045 + t * 5) * 4 * Math.min(1, (-PLANE - TOW - px) / long + 0.15));
	ctx.beginPath();
	for (let i = 0; i <= 24; i++) {
		const px = left + (long * i) / 24;
		ctx[i ? 'lineTo' : 'moveTo'](px, wave(px) - 14);
	}
	for (let i = 24; i >= 0; i--) {
		const px = left + (long * i) / 24;
		ctx.lineTo(px, wave(px) + 14);
	}
	ctx.closePath();
	ctx.fillStyle = colour('#f3f0e6');
	ctx.fill();
	ctx.textBaseline = 'middle';
	let inked = 0; // letters coloured so far (a space takes no colour)
	let at = left + 12;
	for (const letter of BANNER) {
		const wide = ctx.measureText(letter).width;
		if (letter !== ' ') ctx.fillStyle = colour(LETTER_COLOURS[inked++ % LETTER_COLOURS.length]);
		ctx.fillText(letter, at, wave(at + wide / 2) + 1);
		at += wide;
	}
	const edge = -PLANE - TOW;
	lines(ctx, 'rgba(217, 211, 196, 0.7)', 1, `M${edge} ${wave(edge) - 14}L${-PLANE + 6} 0L${edge} ${wave(edge) + 14}`);
	// the plane itself, a little biplane: its shape and colours after Supreo's two pictures, with red wings to stand out at night
	const red = colour('#d8382c');
	const navy = colour('#1f3f7a');
	const cream = colour('#f4eee0');
	const dark = colour('#232530');
	const wing = (x0: number, x1: number, y: number) => {
		lines(ctx, red, 5.5, `M${x0} ${y}H${x1}`);
		lines(ctx, navy, 1.2, `M${x0 + 2} ${y + 2.2}H${x1 - 2}`);
	};
	ctx.lineCap = 'round';
	// the tail fin, and the pilot with a scarf streaming back
	shape(ctx, colour('#f2b632'), 'M-64 -3C-70 -22 -62 -28 -55 -25C-50 -21 -47 -13 -44 -7Z');
	const flap = calm ? 0 : Math.sin(t * 9) * 2.5;
	lines(ctx, red, 3, `M-31 -11Q-39 ${-15 + flap} -48 ${-12 - flap}`);
	dot(ctx, colour('#d9a37a'), -27, -14, 5);
	shape(ctx, colour('#5a3a28'), 'M-32 -14C-32 -22 -22 -22 -22 -15Z');
	lines(ctx, dark, 1.4, 'M-31 -15H-22');
	dot(ctx, colour('#9fd4ee'), -23.5, -15, 1.8);
	// struts with crossed wires between the two wings
	lines(ctx, cream, 1.6, 'M-35 -24V8M-11 -24V8');
	lines(ctx, 'rgba(244, 238, 224, 0.7)', 0.9, 'M-35 -24L-11 8M-11 -24L-35 8');
	// the body: cream, with a navy nose and two stripes toward the tail
	const hull = 'M-66 -4C-50 -8 -36 -11 -20 -11C-7 -11 -2 -7 -2 0C-2 8 -9 12 -21 12C-40 12 -56 4 -66 0Z';
	shape(ctx, cream, hull);
	ctx.save();
	ctx.clip(new Path2D(hull));
	shape(ctx, navy, 'M-12 -14H0V14H-12ZM-50 -14H-44V14H-50ZM-41 -14H-39V14H-41Z');
	ctx.restore();
	lines(ctx, red, 1.6, 'M-38 1H-13');
	wing(-41, -5, -24);
	wing(-34, -8, 8);
	wing(-68, -54, -1); // the tail plane
	// wheels
	lines(ctx, dark, 1.6, 'M-22 12L-16 20L-11 11');
	for (const [x, y, r] of [[-16, 21, 4.5], [-61, 5, 2.4]] as const) {
		dot(ctx, dark, x, y, r);
		dot(ctx, cream, x, y, r * 0.4);
	}
	// the spinner and the turning propeller
	const spin = calm ? 1 : Math.abs(Math.sin(t * 23));
	ctx.fillStyle = 'rgba(150, 180, 225, 0.75)';
	ctx.beginPath();
	ctx.ellipse(2.5, 0, 2, 5 + 13 * spin, 0, 0, Math.PI * 2);
	ctx.fill();
	dot(ctx, colour('#f2b632'), -0.5, 0, 3.4);
	ctx.restore();
};
