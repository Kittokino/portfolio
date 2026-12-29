// January: Kites (24 Dec 2026). Patangs over rooftops at dusk, for the kite season around Makar Sankranti.
// What the visitor can do: move the pointer (a breeze), click a kite (a tug: it loops), click empty sky (another kite goes up),
// drag a kite (fly it; let go and it points home, then glides back), click its thread (it snaps and the kite drifts away),
// pause and point at a kite (its name), click five times quickly anywhere in the sky (a festival sky for a minute), drag a kite so that its thread
// crosses another's (one of the two is cut). The button by "colour" brings kites from around the world, one by one, in place of
// all but one patang, as the evening turns to night and windows light up; then the five quick clicks call a small plane with a New Year banner.
import type { Frame, Theme } from '../engine';
import type { Palette } from '../palettes';
import { drawPlane, drawVisitor, loadBannerFont, planeLength, VISITORS } from './kites-world';

// the tug: a tight loop with two full spins
const TUG_SECONDS = 1.7; // how long it takes
const TUG_LOOP = 0.35; // the radius of the loop, in kite half-heights
const TUG_TURNS = 2; // full turns on the way round

// a few kites always fly very high: tiny, their strings too fine to see (Supreo, 27 Dec 2026)
// each its own size, in half-heights of a near kite, and placed unevenly across the sky so they never look set out
const HIGH_SIZES = [0.2, 0.15, 0.11];
const HIGH_PLACES = [0.14, 0.33, 0.81]; // across, as parts of the width, give or take a little
const HIGH_SPIN_EVERY = 8; // seconds, at least, between one kite's spins; each keeps its own time
// and a kite flown higher than where it rests dwindles, but never to a speck
const HIGH_SMALL = 0.5; // the share of its size left at the very top
const HIGH_REACH = 0.12; // the shortest climb, as a part of the height, over which it can dwindle that far
const NEAR_LEAST = 0.45; // it is never smaller than this, in half-heights of a near kite (a high speck is 0.24 at most)

// now and then a gentle gust crosses the sky: each kite gives to it in turn, then settles (Supreo, 27 Dec 2026)
const GUST_EVERY = [10, 18]; // seconds from one to the next
const GUST_FIRST = 6;
const GUST_CROSS = 1.8; // how long it takes to get from one side to the other
const GUST_SECONDS = 2.8; // and to pass any one kite
const GUST_PUSH = 22; // how far a kite of the usual size is carried downwind, in pixels
const GUST_LIFT = 10; // and lifted
const GUST_LEAN = 0.07; // and tipped, in radians
const GUST_SWELL = 0.45; // how much the wind's sound rises with it, on the breeze's scale of 0 to 1

// a cut kite turns flat and falls in arcs, swinging from side to side like a leaf
const CUT_SECONDS = 10; // how long it stays in sight
const CUT_DRIFT = 34; // how fast it is carried downwind, in pixels a second
const CUT_SWAY = 2.2; // how far each arc reaches to either side, in kite half-heights
const CUT_SWING = 2.1; // how quickly it swings: a full swing there and back takes about 3 s
const CUT_FALL = 26; // how fast it loses height, in pixels a second
const CUT_FLAT = 0.62; // how much of its height it loses to the eye as it turns flat

// the festival: five clicks anywhere in the sky, each within CLICK_GAP of the last, fill it for 45 seconds
const FESTIVAL_CLICKS = 5;
const CLICK_GAP = 1.5;
const FESTIVAL_BUILD = 5; // seconds for the far kites to rise
const FESTIVAL_THIN = 12; // the full sky lasts until here; then no more go up, and they are snapped now and then
const FESTIVAL_SECONDS = 45;
const FIGHTS_END = 15; // the near kites stop fighting this long before the end
const FESTIVAL_KITES = 45; // distant kites in all, medium ones included; on a phone, FESTIVAL_PHONE
const FESTIVAL_PHONE = 23;
const FESTIVAL_MID = 4; // of those, the medium-sized ones between the usual kites and the specks; on a phone, FESTIVAL_MID_PHONE
const FESTIVAL_MID_PHONE = 2;
const UNDER = 4; // specks seen below the rooflines; on a phone, UNDER_PHONE
const UNDER_PHONE = 3;
const MID_SIZE = 0.5; // a medium kite is this big, or a little bigger
const DUEL_EVERY = 6; // seconds or so between fights in one area
// the fights happen around areas of the sky that drift about: two at once (one on a phone), each moving elsewhere after a cut or two
const AREA_APART = 0.4; // two areas are at least this far apart, as a part of the width
const AREA_REST = [2, 5]; // seconds before a new area opens after one goes quiet
const DUEL_CLOSE = 1.7; // they close until their threads cross,
const DUEL_SAW = 2.2; // then saw at each other until one gives
const EMPTY_SECONDS = 5; // the sky is left as it is this long before the usual kites go up again

// kites from around the world
const PATANGS_KEPT = 1; // how many patangs stay on among the visitors (0: none)
const ARRIVE_EVERY = 1.8; // seconds between one visitor going up and the next
const RETURN_AFTER = 4; // a visitor that was cut goes up again this much later
const PLANE_SPEED = 95; // pixels a second
const PLANE_STILL = 7; // reduced motion: the plane does not travel, it is shown this many seconds

// with the world's kites the evening turns to night, and the town lights up as they arrive
const DUSK = ['#04060d', '#101831', '#4a2b42', '#d8702c']; // the sky from the top down
const NIGHT = ['#010207', '#060b1f', '#101a3a', '#2b3566'];
const NIGHTFALL = 4; // seconds, roughly, for the sky to turn
const LIT_SHARE = 0.45; // how many of the windows are lit, at any one time, when all the visitors are up
const WINDOW_HOLD = [7, 22]; // each window keeps to its own clock: it may change this often, in seconds
const WINDOW_FADE = 0.8; // and takes this long to come on or go out

const THREAD = 'rgba(217, 211, 196, 0.5)'; // one thread: the flying line and the bridle look the same
const THREAD_NEAR = 'rgba(195, 190, 176, 0.5)'; // the near kites' thread, 10% darker (26 Dec 2026)
const threadOf = (k: { far: boolean }) => (k.far ? THREAD : THREAD_NEAR);
const THREAD_WIDTH = 0.8;
// kites that are not rigged like a patang: where each leg leaves the frame, on the drawing's own measure (Supreo, 26 Dec 2026)
const BRIDLES: Record<number, [number, number][] | undefined> = {
	[VISITORS.findIndex((v) => v.name === 'Rokkaku')]: [[-28, -40], [28, -40], [-28, 34], [28, 34]], // two from each cross-spar
	[VISITORS.findIndex((v) => v.name === 'Barrilete')]: [[-47, -47], [47, -47], [0, 0]], // the two upper spar ends and the middle
};
const SPIN_ON_RISE = 0.3; // how far through its climb a rising kite spins (0 to 1)
const SPECK_LOOP = 4; // a speck is a few pixels across: its spin needs a wider loop than a near kite's to be seen
const NEAR_SCALE = 0.95; // the large, near kites are drawn 5% smaller (26 Dec 2026); medium and small ones are not
const TURN_SECONDS = 0.7; // let go after a drag, it first turns its nose towards home
const FLUTTER_EVERY = 0.74; // the paper is heard again this often while a kite is on the move

const SWEEP = 70; // a dragged kite is heard only when it moves faster than this, in pixels a second
const MAX_KITES = 7;
// a phone has room for only some of the visitors: they take turns (Supreo, 29 Dec 2026)
const PHONE_VISITORS = 4; // up at once, beside the patang
const SWAP_EVERY = 12; // seconds between one leaving and another taking its place
const LEAVE_SECONDS = 4; // one too many, the oldest flies off into the distance
const LAUNCH_SECONDS = 3.2;
// travelling like a squid: squeeze long and narrow, shoot forward, relax and coast, and again
const STROKE_SECONDS = 0.8;
const LAUNCH_STROKES = LAUNCH_SECONDS / STROKE_SECONDS;
const FAR_RISE = 5; // seconds for a distant kite to climb: quick at first, slowing evenly to a stop (about two thirds of the way in 2 s)
/** How squeezed the kite is at a point f (0 to 1) of a stroke: hardest as it shoots off, relaxed while it coasts. */
const squeeze = (f: number) => Math.sin(Math.PI * Math.min(1, f / 0.45));
/** How far it has got after p (0 to 1) of the whole way, going in strokes: fast at the start of each, then slowing. */
const jetted = (p: number, strokes: number) => {
	const q = clamp(p, 0, 1) * strokes;
	const i = Math.floor(q);
	return Math.min(1, (i + 1 - (1 - (q - i)) ** 3) / strokes);
};
// a distant kite goes up in tugs, closer together at first; in the slack between two of them ("dheel dena": giving it thread) some
// turn a full circle
const FAR_TUGS = [0, 0.18, 0.38, 0.64, 1]; // when each tug starts, as parts of the climb; the last is its end
const FAR_SPINNERS = 0.6; // the share that turn a circle in one of the slacks
/** Where a climbing distant kite has got to (p from 0 to 1), how hard it is being tugged, and how far through a turn it is (0 to 1). */
const farClimb = (p: number, phase: number) => {
	const at = FAR_TUGS.map((t, i) => (i === 0 || i === FAR_TUGS.length - 1 ? t : t + (phase / (Math.PI * 2) - 0.5) * 0.08)); // no two quite together
	let i = 0;
	while (i < at.length - 2 && p >= at[i + 1]) i++;
	const v = clamp((p - at[i]) / (at[i + 1] - at[i]), 0, 1);
	const to = (t: number) => 1 - (1 - t) ** 2; // the whole climb: quick at first, slowing evenly to a stop
	const up = to(at[i]) + (to(at[i + 1]) - to(at[i])) * (0.75 * (1 - (1 - v) ** 3) + 0.25 * v); // a jerk, then easing, never quite still
	const spins = phase % 1 < FAR_SPINNERS && i === 1 + (Math.floor(phase) % 3);
	return { up, pulse: squeeze(v), turn: spins ? clamp((v - 0.3) / 0.7, 0, 1) : 0 };
};
const THREAD_STEP = 0.03; // after a festival, how far to the right of its kite each thread meets the roofs
const DRIFT_BACK = 1.3; // the time constant of the glide home after a drag: it is all but there in about four seconds

/**
 * The five patangs, from Supreo's own sketch of the kites of his childhood in Jaipur (names as he wrote them, "close" by his
 * account; "Gilasdar" is read from the sketch as the glass). Proportions from his photo of a real one: the width is 1.07 times
 * the height, the side corners at mid height.
 */
const DESIGNS = ['Patang', 'Maangdar', 'Gilasdar', 'Topaldar', 'Chaukandar', 'Guddidar', 'Tawa'] as const; // names and spellings as Supreo gives them
const GUDDI = 5; // one round where the bamboo crosses, on a squat cut with a flat bow (from Supreo's picture)
const TWIN = 6; // two yellow rounds and a fan of a tail, kinked sides (from Supreo's picture); only ever a newly launched one

/**
 * The cuts of paper: half-width and height above the side corners (both in half-heights), and how far the two upper edges curve
 * out. From Supreo's memory and reference pictures: a gentle curve towards the top, some squeezed from the top, some stretched.
 */
const SHAPES: { wide: number; top: number; bulge: number; bow?: number }[] = [
	{ wide: 1.07, top: 1, bulge: 0 }, // straight-edged, as the first photo
	{ wide: 1.07, top: 1, bulge: 0.13 }, // the curved top
	{ wide: 1.18, top: 0.8, bulge: 0.11 }, // squeezed from the top
	{ wide: 0.99, top: 1.08, bulge: 0.08 }, // stretched, a little
	{ wide: 1.1, top: 1, bulge: 0 }, // kinked: each upper edge breaks at a shoulder (the Tawa only)
	{ wide: 0.86, top: 0.57, bulge: 0, bow: 0.29 }, // short above the side corners, the bow nearly straight (the Guddidar only)
];
const KINKED = 4;
const SQUAT = 5; // the Guddidar's own cut
/** How high the bow arches, as a share of the height above the side corners, and where it crosses the spine (in half-heights). */
const bowOf = (shape: number) => SHAPES[shape].bow ?? 0.88;
const crossingOf = (shape: number) => 0.75 * bowOf(shape) * SHAPES[shape].top;
const BIG = 1.235; // kites of this size and over are the big ones: about two in five

/**
 * Kite paper: the main colour, the second colour, the little tail triangle, and the name of the colours for the hover. Taken from
 * Supreo's photo of a spread of patangs. The last pair (yellow on green) is kept for the Maangdar, at his word.
 */
const PAPERS = [
	{ a: '#6a35a3', b: '#f3f0e6', tail: '#f08a4b', name: 'purple and white' },
	{ a: '#ee5a70', b: '#f3f0e6', tail: '#6a35a3', name: 'coral and white' },
	{ a: '#e2429c', b: '#14a9c6', tail: '#4a5056', name: 'pink and turquoise' },
	{ a: '#5d6870', b: '#f3f0e6', tail: '#f3f0e6', name: 'slate and white' },
	{ a: '#4a2a86', b: '#ee5a70', tail: '#a85a34', name: 'violet and coral' },
	{ a: '#14a9c6', b: '#f3f0e6', tail: '#e2429c', name: 'turquoise and white' },
	{ a: '#444a50', b: '#ee5a70', tail: '#ee5a70', name: 'charcoal and coral' },
	{ a: '#1f8f4e', b: '#f9d423', tail: '#ee5a70', name: 'green and yellow' },
	{ a: '#cf2a27', b: '#f9d423', tail: '#f9d423', name: 'red and yellow' },
	// the Guddidar only, one picked at random: body, then the round and the tail; keep these last
	{ a: '#e0218a', b: '#f9d423', tail: '#f9d423', name: 'Rajasthani pink and yellow' },
	{ a: '#14a9c6', b: '#cf2a27', tail: '#cf2a27', name: 'turquoise and red' },
	{ a: '#6a35a3', b: '#f9d423', tail: '#f9d423', name: 'purple and yellow' },
	{ a: '#1f8f4e', b: '#f3f0e6', tail: '#f3f0e6', name: 'green and white' },
	{ a: '#f9d423', b: '#cf2a27', tail: '#cf2a27', name: 'yellow and red' },
	{ a: '#f26a1b', b: '#4a2a86', tail: '#4a2a86', name: 'orange and violet' },
];
const GUDDI_PAPERS = 6; // how many colourings the Guddidar has
const GUDDI_PAPER = PAPERS.length - GUDDI_PAPERS; // the first of them
const TWIN_PAPER = GUDDI_PAPER - 1;
const MANGAL_PAPER = TWIN_PAPER - 1;

interface Kite {
	hx: number; // where it rests, as parts of the width and height
	hy: number;
	ox: number; // how far it has been dragged from there
	oy: number;
	anchor: number; // where its string meets the rooftops, as a part of the width
	rest: number; // where that end is sliding to after a festival (-1: it stays where it is)
	size: number; // 0.7 to 1 for an everyday kite, 1.3 and over for a big one
	paper: number;
	design: number;
	shape: number;
	phase: number;
	releasedAt: number; // when it was last let go after a drag (-99: it is not on its way home)
	line: number[]; // the flying line as last drawn: roof x, y, curve x, y, knot x, y
	born: number; // for a launched kite, when it left the roof (-99: it was already up)
	riseSpin: boolean; // still owes a spin on its way up
	tugAt: number;
	tugDir: number;
	flutterAt: number; // when its paper is next heard
	movedAt: number; // when it was last dragged
	far: boolean; // one of the festival's distant kites: small, faint-threaded and silent
	visitor: number; // which of the world's kites this is (-1: a patang)
	x: number; // as last drawn
	y: number;
	s: number;
	rot: number;
}

/** The minute after five tugs. */
interface Festival {
	at: number;
	next: number; // when something next happens in the sky
	cutAt: number; // while the sky empties: when the next distant kite may be snapped
	dartAt: number; // when a near kite next darts across
	areas: (Area | null)[]; // where the fights are; a null one is between areas
	openAt: number[]; // when each empty one opens again
	launchAt: number; // when a near kite may next go up to replace one that was cut
}

/** Two near kites fighting: when it began, and for each where it is heading and where its roof end is going. */
interface Area {
	x: number; // the middle of its fights, as parts of the width and height
	y: number;
	vx: number; // its drift, in the same parts per second
	vy: number;
	duel: Duel | null;
	duelAt: number; // when the next fight here may start
	left: number; // cuts to go before it goes quiet
}

interface Duel {
	at: number;
	sides: { kite: Kite; hx: number; hy: number; anchor: number; dir: number }[];
}

/** A kite whose thread has snapped. */
interface Loose {
	kite: Kite;
	at: number;
	x: number;
	y: number;
	s: number;
	rot: number;
	dir: number; // the way the wind takes it
	lower: [number, number][]; // the thread left on the roof side
	upper: [number, number][]; // the thread that goes with the kite, from the knot
}

interface Tree {
	x: number;
	top: number; // the top of the tree, as a part of the roof band
	r: number; // the reach of its crown
	form: number; // the tree's own shape, 0 to 1: how its leaves are bunched, how wide, which way round
}

interface Block {
	x: number;
	w: number;
	top: number; // height above the bottom edge, as a part of the roof band
	extra: number; // 0 nothing, 1 water tank, 2 dome, 3 chhatri (a small domed pavilion), 4 a stepped top
	windows: [number, number][]; // from the block's left and its roof, in pixels (faint now; some will light up at night)
}

const rnd = (lo: number, hi: number) => lo + Math.random() * (hi - lo);
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const ease = (u: number) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(u, 0, 1));

/** A colour part of the way (u, 0 to 1) from one to another. */
const mix = (from: string, to: string, u: number) => {
	const a = parseInt(from.slice(1), 16);
	const b = parseInt(to.slice(1), 16);
	const part = (shift: number) => Math.round(((a >> shift) & 255) * (1 - u) + ((b >> shift) & 255) * u);
	return `#${((1 << 24) | (part(16) << 16) | (part(8) << 8) | part(0)).toString(16).slice(1)}`;
};

/** A number from 0 to 1 that is always the same for the same seed. */
const chance = (seed: number) => Math.abs(Math.sin(seed) * 43758.5453) % 1;

/** The same colour as a shade of grey, for colour off. */
const grey = (hex: string) => {
	const n = parseInt(hex.slice(1), 16);
	const l = Math.round(0.3 * (n >> 16) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255));
	return `rgb(${l}, ${l}, ${l})`;
};

export function kites(): Theme {
	let w = 1;
	let h = 1;
	let band = 200; // the height of the rooftops
	let list: Kite[] = [];
	let loose: Loose[] = [];
	let leaving: { kite: Kite; at: number }[] = []; // on their way out of sight, to make room
	let festival: Festival | null = null;
	let clicks = 0; // how many quick ones in a row
	let clickedAt = -99;
	let refillAt = -1; // after a festival, when the next of the usual kites goes up (-1: not refilling)
	let touching = new Set<Kite>(); // the kites whose threads the held one is against: only a new touch counts
	let strikeAfter = 0; // a short rest after a strike, so one sweep does not clear the sky
	let layers: Block[][] = [[], [], []]; // far (tallest), middle, front
	let trees: Tree[][] = [[], [], []]; // in the same rows as the town
	let stars: [number, number, number][] = [];
	let windX = 0.25;
	let windY = 0;
	let held: Kite | null = null;
	let moved = 0; // pixels the held kite has been moved since it was last drawn
	let speed = 0; // and how fast that is, smoothed, in pixels a second
	let grabbedAt = 0; // when it was taken hold of: it counts as dragged only once it has moved since
	let now = 0;
	let world = false; // the kites of the world are up
	let launches = 0; // patangs sent up so far: every third one spins on the way
	let visitAt = 0; // when the next visitor may go up
	let queue: number[] = []; // the visitors in the order they take their turns on a phone
	let swapAt = 0; // and when the longest up makes way for the next
	let gone: number[] = []; // for each visitor, when it may go up again
	let plane: { at: number } | null = null;
	let night = 0; // 0 the sunset, 1 night
	let lights = 0; // how far the town has lit up, 0 to 1
	let townClock = 0; // what time the windows go by (it stands still for a visitor who asks for less motion)
	let arrived = 0; // how many of the visitors have gone up this time (one that is cut does not turn the lights down)
	let breezeAt = 0; // when the sound was last told how hard it blows
	let gust = { at: -99, dir: 1 }; // the last one to set out, and which way it went
	let gustNext = GUST_FIRST;
	let airTime: number | null = null; // what loose ribbons move by; null for a visitor who asks for less motion
	let high: { x: number; y: number; size: number; paper: number; design: number; shape: number; phase: number }[] = [];

	const drawHigh = (ctx: CanvasRenderingContext2D, f: Frame, colourful: boolean) => {
		for (const q of high) {
			const still = f.calm ? 0 : 1;
			// the largest is being flown about: it goes its own way, against the wind and gusts as often as with them
			const roves = !f.calm && q.size === HIGH_SIZES[0];
			const reach = Math.max(36, w * 0.07);
			const x = q.x * w + (roves ? (Math.sin(f.t * 0.23 + q.phase) * 0.75 + Math.sin(f.t * 0.61 + q.phase * 3) * 0.25) * reach : still * (Math.sin(f.t * 0.13 + q.phase) * 14 + gust.dir * gustAt(q.x * w, f.t) * 6));
			const y = q.y * h + (roves ? Math.sin(f.t * 0.37 + q.phase * 2) * 0.3 * reach : still * Math.sin(f.t * 0.21 + q.phase * 2) * 5);
			// the other two spin now and then, exactly as a front kite does when clicked: a tight loop with two full turns
			const half = unit() * q.size;
			const u = ((f.t + q.phase * 7) % (HIGH_SPIN_EVERY + q.phase)) / TUG_SECONDS; // under 1 while it spins
			const turn = !f.calm && !roves && u < 1 ? ease(u) * Math.PI * 2 : 0;
			const way = q.phase < Math.PI ? 1 : -1;
			ctx.save();
			ctx.globalAlpha = 0.8; // a little into the haze
			ctx.translate(x + way * Math.sin(turn) * half * TUG_LOOP, y - (1 - Math.cos(turn)) * half * TUG_LOOP);
			ctx.rotate((roves ? Math.cos(f.t * 0.23 + q.phase) * 0.35 : windX * 0.28) + way * turn * TUG_TURNS); // the wanderer's nose leans the way it is going
			drawPatang(ctx, half, q.paper, q.design, q.shape, colourful);
			ctx.restore();
		}
	};

	/** How hard the gust is blowing at x just now, 0 to 1: it swells and dies away smoothly. */
	const gustAt = (x: number, t: number) => {
		const across = clamp(x / Math.max(1, w), 0, 1);
		const u = (t - gust.at - (gust.dir > 0 ? across : 1 - across) * GUST_CROSS) / GUST_SECONDS;
		return u > 0 && u < 1 ? Math.sin(Math.PI * u) ** 2 : 0;
	};

	const unit = () => clamp(Math.min(w, h) * 0.0495, 21, 41); // a near kite's half-height
	const skyBottom = () => h - band - unit();

	const usual = () => (w < 600 ? 3 : 5); // how many kites fly on an ordinary evening

	/** Whichever of 0..n-1 is least used among the kites already up (at random between equals). */
	const rarest = (n: number, of: (k: Kite) => number) => {
		const count = Array.from({ length: n }, (_, i) => list.filter((k) => of(k) === i).length);
		const least = Math.min(...count);
		const free = count.map((c, i) => (c === least ? i : -1)).filter((i) => i >= 0);
		return free[Math.floor(Math.random() * free.length)];
	};

	const makeKite = (hx: number, hy: number, born = -99, far = false): Kite => {
		// now and then a kite sent up by a click is the sixth one, never one that was there to begin with, and only one at a time
		const twin = !far && born >= 0 && !list.some((k) => k.design === TWIN) && Math.random() < 0.3;
		const design = twin ? TWIN : rarest(TWIN, (k) => k.design);
		const big = list.filter((k) => k.size >= BIG).length < Math.floor((list.length + 2) / 3);
		return {
			hx, hy, ox: 0, oy: 0, anchor: clamp(hx + rnd(-0.14, 0.14), 0.03, 0.97), rest: -1, size: far ? rnd(w < 600 ? 0.1 : 0.08, 0.16) : big ? rnd(BIG, BIG + 0.235) : rnd(0.7, 1),
			shape: twin ? KINKED : design === GUDDI ? SQUAT : rarest(KINKED, (k) => k.shape),
			paper: twin ? TWIN_PAPER : design === GUDDI ? GUDDI_PAPER + Math.floor(Math.random() * GUDDI_PAPERS) : design === 1 ? MANGAL_PAPER : rarest(MANGAL_PAPER, (k) => k.paper), design,
			phase: rnd(0, 6.28), born, visitor: -1, releasedAt: -99, line: [0, 0, 0, 0, 0, 0], tugAt: -99, tugDir: 1, flutterAt: 0, movedAt: -99, far, x: 0, y: 0, s: 0, rot: 0,
			riseSpin: born >= 0 && !far && launches++ % 3 === 0,
		};
	};

	/** Where a new kite goes: the clicked point, or the nearest clear patch beside it, so kites never pile up in one place. */
	const clearSpot = (x: number, y: number): [number, number] => {
		const u = unit();
		const gap = (px: number, py: number) => Math.min(1e9, ...list.map((k) => Math.hypot(k.hx * w - px, k.hy * h - py)));
		let best: [number, number] = [x, y];
		let bestGap = gap(x, y);
		for (const r of [2.8, 4.6, 6.4]) {
			if (bestGap > u * 2.6) break;
			for (let i = 0; i < 8; i++) {
				const a = (i / 8) * Math.PI * 2 + rnd(0, 0.7);
				const px = clamp(x + Math.cos(a) * r * u, w * 0.05, w * 0.95);
				const py = clamp(y + Math.sin(a) * r * u, h * 0.1, skyBottom());
				const g = gap(px, py);
				if (g > bestGap) [best, bestGap] = [[px, py], g];
			}
		}
		return best;
	};

	// the town is the same every time it is built (a small fixed sequence of numbers), so it does not jump when the window is resized
	const buildTown = () => {
		let seed = 7;
		const next = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
		const narrow = w < 600;
		const row = (min: number, range: number, wMin: number, wRange: number, extras: number[]) => {
			const out: Block[] = [];
			for (let x = -10 - next() * 30; x < w + 10; ) {
				const bw = wMin + next() * wRange;
				const extra = next() < 0.4 ? extras[Math.floor(next() * extras.length)] : 0;
				// windows from their own sequence, so that adding them leaves the town as it was
				let k = Math.floor(x * 7 + bw * 13) + 1000;
				const pick = () => ((k = (k * 48271) % 2147483647) / 2147483647);
				const windows: [number, number][] = [];
				for (let dx = 9; dx + 7 < bw - 5; dx += 17) {
					for (let dy = 12; dy < 90; dy += 23) if (pick() < 0.3) windows.push([dx, dy]);
				}
				out.push({ x, w: bw, top: min + next() * range, extra, windows });
				x += bw - 1;
			}
			return out;
		};
		layers = [
			row(0.74, narrow ? 0.34 : 0.56, 34, 52, [2, 0, 0, 4]), // few stepped tops (Supreo: too many)
			row(0.66, narrow ? 0.26 : 0.34, 44, 70, [2, 3, 1]),
			row(0.5, 0.24, 56, 90, [1, 2, 3]),
		];
		// trees among the roofs of the two nearer rows: full, round-crowned ones (neem, peepal)
		const grove = (gap: number, min: number, range: number, r: number) => {
			const out: Tree[] = [];
			for (let x = next() * gap * 0.6; x < w; x += gap * (0.6 + next() * 0.9)) {
				const top = min + next() * range;
				const reach = r * (0.75 + next() * 0.5);
				// its shape comes from where it stands, so the town's own sequence of numbers is not disturbed
				const form = Math.abs(Math.sin(x * 12.9898) * 43758.5453) % 1;
				out.push({ x, top, r: reach, form });
			}
			return out;
		};
		trees = [[], grove(narrow ? 140 : 250, narrow ? 0.86 : 0.98, narrow ? 0.12 : 0.2, narrow ? 16 : 27), grove(narrow ? 170 : 330, narrow ? 0.68 : 0.78, narrow ? 0.1 : 0.16, narrow ? 19 : 32)];
		stars = Array.from({ length: Math.round((w * h) / 16000) }, () => [next(), next() * 0.5, 0.2 + next() * 0.5]);
	};

	const roofAt = (x: number) => {
		const b = layers[2].find((q) => x >= q.x && x < q.x + q.w);
		return h - band * (b ? b.top : 0.6);
	};

	/** The top of the tallest building at x, near or far: what the eye takes for the roofline. */
	const skylineAt = (x: number) => h - band * Math.max(0.6, ...layers.map((l) => l.find((q) => x >= q.x && x < q.x + q.w)?.top ?? 0));

	const drawSky = (ctx: CanvasRenderingContext2D, colourful: boolean) => {
		const c = (hex: string) => (colourful ? hex : grey(hex));
		const g = ctx.createLinearGradient(0, 0, 0, h - band * 0.78); // the glow ends above the roofs, so it shows behind them
		[0, 0.5, 0.76, 1].forEach((at, i) => g.addColorStop(at, c(mix(DUSK[i], NIGHT[i], night))));
		ctx.fillStyle = g;
		ctx.fillRect(0, 0, w, h);
		ctx.fillStyle = '#ffffff';
		for (const [sx, sy, a] of stars) {
			ctx.globalAlpha = Math.min(1, a * (1 - sy * 1.6) * (1 + 0.8 * night));
			ctx.fillRect(sx * w, sy * h, 1.4, 1.4);
			// more come out as it darkens
			ctx.globalAlpha = a * (1 - sy) * night;
			ctx.fillRect((1 - sx) * w, ((sy * 1.37) % 0.55) * h, 1.2, 1.2);
		}
		ctx.globalAlpha = 1;
	};

	/** One row of the town. The farther rows are paler, so the depth reads against the sunset. */
	const drawTown = (ctx: CanvasRenderingContext2D, layer: number, colourful: boolean) => {
		const tone = ['#321f36', '#181224', '#05060a'][layer];
		ctx.fillStyle = colourful ? tone : grey(tone);
		const dome = (cx: number, base: number, r: number) => {
			ctx.beginPath();
			ctx.arc(cx, base, r, Math.PI, 0);
			ctx.fill();
		};
		for (const b of layers[layer]) {
			const top = h - band * b.top;
			const mid = b.x + b.w / 2;
			ctx.fillRect(b.x, top, b.w, h - top);
			if (b.extra === 1) {
				ctx.fillRect(b.x + b.w * 0.55, top - 22, 22, 16);
				ctx.fillRect(b.x + b.w * 0.55 + 3, top - 7, 3, 7);
				ctx.fillRect(b.x + b.w * 0.55 + 16, top - 7, 3, 7);
			} else if (b.extra === 2) {
				dome(mid, top, b.w * 0.24);
			} else if (b.extra === 3) {
				// a chhatri: a dome on three slim columns, as on the roofs of Jaipur
				for (const dx of [-12, -1.5, 9]) ctx.fillRect(mid + dx, top - 16, 3, 16);
				ctx.fillRect(mid - 17, top - 19, 34, 4);
				dome(mid, top - 18, 13);
			} else if (b.extra === 4) {
				ctx.fillRect(b.x + b.w * 0.2, top - 14, b.w * 0.6, 15);
				ctx.fillRect(b.x + b.w * 0.34, top - 26, b.w * 0.32, 13);
			}
		}
		ctx.strokeStyle = colourful ? 'rgba(255, 206, 140, 0.13)' : 'rgba(230, 230, 230, 0.11)';
		ctx.lineWidth = 1;
		const lowest = h - (w < 600 ? 190 : 100); // none behind the footer's words
		ctx.beginPath();
		for (const b of layers[layer]) {
			for (const [dx, dy] of b.windows) {
				const x = b.x + dx;
				const y = h - band * b.top + dy;
				if (y > lowest) continue;
				ctx.moveTo(x, y + 11);
				ctx.lineTo(x, y + 3);
				ctx.arc(x + 3.5, y + 3, 3.5, Math.PI, 0);
				ctx.lineTo(x + 7, y + 11);
				ctx.closePath();
			}
		}
		ctx.stroke();
		if (lights > 0.01) {
			// the windows that are lit, the same ones each time; the farther rows glow more faintly
			const warm = colourful ? '#ffc76b' : grey('#ffc76b');
			ctx.fillStyle = warm;
			for (const b of layers[layer]) {
				for (const [dx, dy] of b.windows) {
					const x = b.x + dx;
					const y = h - band * b.top + dy;
					if (y > lowest) continue;
					// every so often a window draws its lot again, so some go out as others come on
					const seed = x * 12.9898 + dy * 78.233 + layer * 37.7;
					const hold = WINDOW_HOLD[0] + (WINDOW_HOLD[1] - WINDOW_HOLD[0]) * chance(seed + 1);
					const spell = townClock / hold + chance(seed + 2);
					const n = Math.floor(spell);
					const lit = (k: number) => clamp((lights * LIT_SHARE - chance(seed + k * 7.31)) / 0.02, 0, 1);
					const change = clamp(((spell - n) * hold) / WINDOW_FADE, 0, 1);
					const on = lit(n - 1) * (1 - change) + lit(n) * change;
					if (!on) continue;
					ctx.globalAlpha = on * [0.45, 0.65, 0.85][layer];
					ctx.beginPath();
					ctx.moveTo(x, y + 11);
					ctx.lineTo(x, y + 3);
					ctx.arc(x + 3.5, y + 3, 3.5, Math.PI, 0);
					ctx.lineTo(x + 7, y + 11);
					ctx.fill();
				}
			}
			ctx.globalAlpha = 1;
			ctx.fillStyle = colourful ? tone : grey(tone);
		}
		for (const t of trees[layer]) drawTree(ctx, t);
	};

	/** A clump of leaves: a rounded mass with a ragged edge of many small ones. */
	const clump = (ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number) => {
		ctx.beginPath();
		ctx.ellipse(x, y, rx * 0.9, ry * 0.9, 0, 0, Math.PI * 2);
		const leaf = Math.max(1.6, Math.min(rx, ry) * 0.17);
		const n = Math.max(9, Math.round(((rx + ry) * Math.PI) / (leaf * 1.35)));
		for (let i = 0; i < n; i++) {
			const a = (i / n) * Math.PI * 2;
			const out = 0.9 + 0.09 * Math.sin(i * 2.3 + x) + 0.04 * Math.sin(i * 5.1 + y);
			const r = leaf * (0.75 + 0.45 * Math.abs(Math.sin(i * 3.7 + x)));
			const lx = x + Math.cos(a) * rx * out;
			const ly = y + Math.sin(a) * ry * out;
			ctx.moveTo(lx + r, ly);
			ctx.arc(lx, ly, r, 0, Math.PI * 2);
		}
		ctx.fill();
	};

	/** One tree, from the bottom of the picture up, after Supreo's two silhouettes: a tall one with open branches, or a broad dense crown. */
	const drawTree = (ctx: CanvasRenderingContext2D, t: Tree) => {
		const top = h - band * t.top;
		const r = t.r;
		const x = t.x;
		ctx.strokeStyle = ctx.fillStyle;
		ctx.lineCap = 'round';
		const trunk = (from: number, wide: number) => {
			ctx.beginPath();
			ctx.moveTo(x - wide * 1.7, h);
			ctx.quadraticCurveTo(x - wide * 0.8, h - (h - from) * 0.4, x - wide * 0.5, from);
			ctx.lineTo(x + wide * 0.5, from);
			ctx.quadraticCurveTo(x + wide * 0.8, h - (h - from) * 0.4, x + wide * 1.7, h);
			ctx.fill();
		};
		const branch = (x0: number, y0: number, x1: number, y1: number, wide: number) => {
			ctx.lineWidth = wide;
			ctx.beginPath();
			ctx.moveTo(x0, y0);
			ctx.quadraticCurveTo(x0 + (x1 - x0) * 0.25, y0 + (y1 - y0) * 0.75, x1, y1);
			ctx.stroke();
		};
		// no two alike: the leaves are bunched differently, some crowns wider, some taller, some the other way round
		const side = t.form < 0.5 ? 1 : -1;
		const vary = (i: number) => ((t.form * (7 + i * 3)) % 1) - 0.5; // -0.5 to 0.5
		const wide = 1 + vary(0) * 0.4;
		const high = 1 + vary(1) * 0.45;
		const leaves = (dx: number, dy: number, rx: number, ry: number, i: number) =>
			clump(ctx, x + side * (dx + vary(i) * 0.35) * r * wide, top + r * (1.45 - (1.45 - dy - vary(i + 3) * 0.25) * high), r * rx * wide * (1 + vary(i + 1) * 0.25), r * ry * (1 + vary(i + 2) * 0.25));
		trunk(top + r * 1.7, r * 0.34);
		branch(x, top + r * 2.6, x - r * 0.8 * wide, top + r * 1.6, r * 0.16);
		branch(x, top + r * 2.5, x + r * 0.85 * wide, top + r * 1.6, r * 0.15);
		leaves(vary(2) * 0.6, 0.8, 1.05, 0.8, 2);
		leaves(-0.95, 1.3, 0.85, 0.65, 4);
		leaves(0.95, 1.3, 0.85, 0.65, 6);
		if (t.form > 0.55) leaves(0.55, 0.55, 0.7, 0.55, 8); // some have an extra bunch high on one side
		clump(ctx, x, top + r * 1.45, r * 1.05 * wide, r * 0.6);
		ctx.lineCap = 'butt';
	};

	/**
	 * One powerline: three sagging wires right across the picture, carried by two poles. The poles have no crossbar and stop at the
	 * top wire (Supreo: nothing that reads as a cross).
	 */
	const drawWires = (ctx: CanvasRenderingContext2D, colourful: boolean) => {
		const py = h - band * 1.42 + h * 0.05;
		const poles = w < 600 ? [w * 0.3, w * 0.9] : [w * 0.42, w * 0.88];
		const stops = [-40, ...poles, w + 40];
		ctx.fillStyle = ctx.strokeStyle = colourful ? '#120d1c' : grey('#120d1c');
		for (const px of poles) {
			ctx.beginPath();
			ctx.moveTo(px - 4, h);
			ctx.lineTo(px - 2.2, py);
			ctx.lineTo(px + 2.2, py);
			ctx.lineTo(px + 4, h);
			ctx.fill();
		}
		ctx.lineWidth = 1.1;
		for (let i = 0; i < 3; i++) {
			const y = py + 0.5 + i * 11;
			ctx.beginPath();
			ctx.moveTo(stops[0], y);
			for (let j = 1; j < stops.length; j++) {
				const span = stops[j] - stops[j - 1];
				// a longer span sags more
				ctx.quadraticCurveTo(stops[j - 1] + span / 2, y + Math.min(46, span * 0.075) + i * 2, stops[j], y);
			}
			ctx.stroke();
		}
	};

	/** One patang, centred on (0, 0) with half-height s: the paper in its cut and pattern, the spine, the bow and the tail triangle. */
	const drawPatang = (ctx: CanvasRenderingContext2D, s: number, paper: number, design: number, shape: number, colourful: boolean) => {
		const p = PAPERS[paper];
		const c = (hex: string) => (colourful ? hex : grey(hex));
		const { wide, top, bulge } = SHAPES[shape];
		const bow = bowOf(shape);
		const crossing = crossingOf(shape);
		const half = s * wide;
		const t = s * top; // from the side corners up to the top corner
		// each upper edge is a curve whose control point stands out from the middle of the straight edge
		const len = Math.hypot(half, t);
		const cx = half / 2 + (t / len) * bulge * s * 2;
		const cy = -t / 2 - (half / len) * bulge * s * 2;
		const outline = (dy = 0) => {
			ctx.beginPath();
			ctx.moveTo(0, -t + dy);
			if (shape === KINKED) {
				ctx.lineTo(half * 0.7, -t * 0.56 + dy);
				ctx.lineTo(half, dy);
				ctx.lineTo(0, s + dy);
				ctx.lineTo(-half, dy);
				ctx.lineTo(-half * 0.7, -t * 0.56 + dy);
			} else {
				ctx.quadraticCurveTo(cx, cy + dy, half, dy);
				ctx.lineTo(0, s + dy);
				ctx.lineTo(-half, dy);
				ctx.quadraticCurveTo(-cx, cy + dy, 0, -t + dy);
			}
			ctx.closePath();
		};
		const poly = (fill: string, pts: number[]) => {
			ctx.fillStyle = c(fill);
			ctx.beginPath();
			ctx.moveTo(pts[0], pts[1]);
			for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
			ctx.closePath();
			ctx.fill();
		};
		const faded = ctx.globalAlpha; // less than 1 for a kite going out of sight
		ctx.globalAlpha = 0.95 * faded;
		// the paper, then the pattern, kept inside the cut
		ctx.save();
		outline();
		ctx.fillStyle = c(design === 0 || design === 2 || design === GUDDI || design === TWIN ? p.a : p.b);
		ctx.fill();
		ctx.clip();
		if (design === 1) {
			// Maangdar: a band of the second colour along the two upper edges
			outline(s * 0.43);
			ctx.fillStyle = c(p.a);
			ctx.fill();
		} else if (design === 2) {
			// Gilasdar: a glass hanging from the top corner
			poly(p.b, [0, -t * 1.2, half * 0.3, -t * 1.1, half * 0.21, -t * 0.2, half * 0.14, -t * 0.12, -half * 0.14, -t * 0.12, -half * 0.21, -t * 0.2, -half * 0.3, -t * 1.1]);
		} else if (design === 3) {
			// Topaldar: the colour changes on the line from side corner to side corner
			ctx.fillStyle = c(p.a);
			ctx.fillRect(-half, 0, half * 2, s);
		} else if (design === 4) {
			// Chaukandar: four squares, the two side ones in the main colour
			for (const d of [-1, 1]) poly(p.a, [0, 0, (d * half) / 2, -t / 2, d * half, -t, d * half * 1.5, 0, d * half, s, (d * half) / 2, s / 2]);
		} else if (design === GUDDI) {
			// Guddidar: a single round where the spine meets the bow
			ctx.fillStyle = c(p.b);
			ctx.beginPath();
			ctx.arc(0, -crossing * s, s * 0.24, 0, Math.PI * 2);
			ctx.fill();
		} else if (design === TWIN) {
			ctx.fillStyle = c(p.b);
			for (const d of [-1, 1]) {
				ctx.beginPath();
				ctx.arc(d * half * 0.4, -s * 0.2, s * 0.22, 0, Math.PI * 2);
				ctx.fill();
			}
		}
		ctx.restore();
		ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
		ctx.lineWidth = 1;
		outline();
		ctx.stroke();
		if (design === TWIN) {
			// its tail is a wide fan, with blue tips at head and foot
			ctx.fillStyle = c(p.tail);
			ctx.beginPath();
			ctx.moveTo(0, s * 0.4);
			ctx.arc(0, s * 0.4, s * 0.72, Math.PI * 0.22, Math.PI * 0.78);
			ctx.fill();
			poly('#2b56b8', [0, -t * 1.14, s * 0.1, -t * 0.9, -s * 0.1, -t * 0.9]);
			poly('#2b56b8', [0, s * 0.88, s * 0.11, s * 1.2, -s * 0.11, s * 1.2]);
		} else poly(p.tail, [0, s * 0.75, s * 0.29, s * 1.07, 0, s * 1.14, -s * 0.29, s * 1.07]);
		ctx.globalAlpha = faded;
		// the bamboo: a spine and one bow
		ctx.strokeStyle = 'rgba(46, 28, 18, 0.85)';
		ctx.lineWidth = Math.max(0.8, s * 0.03);
		ctx.beginPath();
		ctx.moveTo(0, -t);
		ctx.lineTo(0, s);
		ctx.moveTo(-half, 0);
		ctx.bezierCurveTo(-half * 0.62, -t * bow, half * 0.62, -t * bow, half, 0);
		ctx.stroke();
	};

	/** The paper with its bridle (kanni), already placed: one thread from where the spine crosses the bow, one from low on the spine, meeting at the knot. */
	const drawBody = (ctx: CanvasRenderingContext2D, k: Kite, s: number, grown: number, knot: [number, number], colourful: boolean) => {
		if (k.visitor < 0) drawPatang(ctx, s, k.paper, k.design, k.shape, colourful);
		else {
			const air = airTime === null ? undefined : { t: airTime, lean: windX + gust.dir * gustAt(k.x, airTime) };
			drawVisitor(ctx, s, k.visitor, (hex) => (colourful ? hex : grey(hex)), air);
		}
		ctx.strokeStyle = threadOf(k);
		ctx.lineWidth = THREAD_WIDTH / grown;
		ctx.beginPath();
		const legs = BRIDLES[k.visitor];
		if (legs) {
			for (const [x, y] of legs) {
				ctx.moveTo((x * s) / 66, (y * s) / 66);
				ctx.lineTo(knot[0], knot[1]);
			}
		} else {
			ctx.moveTo(0, -s * crossingOf(k.shape));
			ctx.lineTo(knot[0], knot[1]);
			ctx.lineTo(0, 0.45 * s);
		}
		ctx.stroke();
	};

	const knotSide = (k: Kite) => (k.anchor < k.hx ? -1 : 1) * 0.32; // never flat against the spine, so the triangle shows

	/**
	 * Where the knot sits, on the kite's own axes: drawn out from the paper toward the side the string pulls, so both bridle threads
	 * are taut and turn with it. (dx, dy) points from the kite to where the string goes. It never lies flat along the spine.
	 */
	const knotFor = (k: Kite, s: number, dx: number, dy: number, rot: number): [number, number] => {
		const d = Math.hypot(dx, dy) || 1;
		const lx = (dx * Math.cos(rot) + dy * Math.sin(rot)) / d;
		const ly = (dy * Math.cos(rot) - dx * Math.sin(rot)) / d;
		const side = Math.abs(lx) > 0.02 ? Math.sign(lx) : Math.sign(knotSide(k));
		return [side * clamp(Math.abs(lx) * 0.9, 0.24, 0.5) * s, (0.02 + 0.16 * ly) * s];
	};

	/** How clearly a distant kite's string shows: about half of those low over the roofs have a faint one, the rest none. */
	const farThread = (k: Kite) => (k.size >= MID_SIZE ? 0.2 : 0);

	const drawKite = (ctx: CanvasRenderingContext2D, k: Kite, f: Frame, colourful: boolean) => {
		const sway = f.calm ? 0.5 : 1;
		const ax = k.anchor * w;
		const ay = roofAt(ax);
		// dragged farther than it rests, the string is longer and the kite is farther off, so smaller; drawn in, bigger
		const rest = Math.hypot(k.hx * w - ax, k.hy * h - ay);
		const out = Math.hypot((k.hx + k.ox) * w - ax, (k.hy + k.oy) * h - ay);
		const size = k.size * (k.far ? 1 : NEAR_SCALE) * clamp(Math.pow(rest / Math.max(1, out), 0.8), 0.5, 1.5);
		// flown up from where it rests, it dwindles; its sway and lean are left as they were, so it stays under the hand
		const risen = k.far ? 0 : ease(clamp(-k.oy / Math.max(HIGH_REACH, k.hy - 0.08), 0, 1));
		const s = Math.max(unit() * size * (1 - (1 - HIGH_SMALL) * risen), Math.min(unit() * size, unit() * NEAR_LEAST));
		let x = (k.hx + k.ox) * w + (windX * 70 + Math.sin(f.t * 0.7 + k.phase) * 16 * sway) * size;
		let y = (k.hy + k.oy) * h + (windY * 40 + Math.sin(f.t * 1.1 + k.phase * 2) * 10 * sway) * size;
		let rot = windX * 0.28 + Math.sin(f.t * 0.9 + k.phase) * 0.1 * sway;
		const puff = f.calm || k === held ? 0 : gustAt(x, f.t);
		x += gust.dir * puff * GUST_PUSH * size;
		y -= puff * GUST_LIFT * size;
		rot += gust.dir * puff * GUST_LEAN;
		if (k.releasedAt >= 0) {
			// on the way home: the nose turns to where it is going, and straightens up again as it gets there
			const far = Math.hypot(k.ox * w, k.oy * h);
			if (far < 4) k.releasedAt = -99;
			else {
				const heading = Math.atan2(-k.ox * w, k.oy * h);
				const turn = Math.atan2(Math.sin(heading - rot), Math.cos(heading - rot));
				rot += turn * ease((f.t - k.releasedAt) / TURN_SECONDS) * clamp((far - 4) / (unit() * 2), 0, 1);
			}
		}
		const gone = k.born < 0 ? 1 : clamp((f.t - k.born) / (k.far ? FAR_RISE : LAUNCH_SECONDS), 0, 1);
		const climb = k.far && gone < 1 && !f.calm ? farClimb(gone, k.phase) : null;
		const up = gone >= 1 ? 1 : f.calm ? ease(gone) : climb ? climb.up : jetted(gone, LAUNCH_STROKES);
		let pulse = 0; // how hard it is squeezing just now
		if (gone < 1) {
			const heading = Math.atan2(x - ax, ay - y); // nose first, the way it is going
			rot += Math.atan2(Math.sin(heading - rot), Math.cos(heading - rot)) * (1 - gone * gone);
			x = ax + (x - ax) * up;
			y = ay + (y - ay) * up;
			if (climb) {
				pulse = climb.pulse * (1 - gone * 0.5);
				// given thread, it wheels round and drops a little before the next tug takes hold
				rot += ease(climb.turn) * Math.PI * 2 * (k.phase < Math.PI ? 1 : -1);
				y += Math.sin(climb.turn * Math.PI) * unit() * 0.3;
			} else if (!f.calm) pulse = squeeze((gone * LAUNCH_STROKES) % 1) * (1 - gone * 0.5);
		} else if (k.releasedAt >= 0 && !f.calm) {
			const gliding = f.t - k.releasedAt - TURN_SECONDS;
			if (gliding > 0) pulse = squeeze((gliding / STROKE_SECONDS) % 1) * clamp(Math.hypot(k.ox * w, k.oy * h) / (unit() * 3), 0, 1);
		}
		// part of the way up, one in three loops round, as if tugged, and carries on climbing
		if (k.riseSpin && gone >= SPIN_ON_RISE && gone < 1) {
			k.riseSpin = false;
			if (!f.calm) {
				k.tugAt = f.t;
				k.tugDir = k.phase < Math.PI ? 1 : -1;
			}
		}
		let narrowSpin = 1;
		let narrow = 1 - 0.24 * pulse;
		const long = 1 + 0.16 * pulse;
		const u = (f.t - k.tugAt) / TUG_SECONDS;
		if (u > 0 && u < 1) {
			const a = ease(u) * Math.PI * 2;
			const loop = TUG_LOOP * (k.far && k.size < MID_SIZE && !f.calm ? SPECK_LOOP : 1);
			x += k.tugDir * Math.sin(a) * s * loop;
			y -= (1 - Math.cos(a)) * s * loop;
			// a speck also flips over as it goes, catching the light
			if (k.far && k.size < MID_SIZE && !f.calm) narrowSpin = 0.25 + 0.75 * Math.abs(Math.cos(a * 2));
			rot += k.tugDir * a * TUG_TURNS;
		}
		narrow *= narrowSpin;
		k.x = x;
		k.y = y;
		k.s = s;
		// the paper is heard softer the farther off: while a dragged kite is really moving, in runs while it is going up or gliding home
		const dragged = k === held && k.movedAt > grabbedAt;
		if (k === held) {
			speed += (moved / Math.max(f.dt, 0.008) - speed) * (1 - Math.exp(-f.dt / 0.08));
			moved = 0;
			// a resting or barely moving hand makes no sound; a quicker sweep a louder one
			if (speed > SWEEP) {
				const sweep = 0.45 + 0.55 * clamp((speed - SWEEP) / 500, 0, 1);
				f.fx({ kind: 'drag', pan: clamp((x / w - 0.5) * 1.6, -1, 1), size: k.size, loud: clamp((s / unit()) ** 2, 0.12, 1.3) * sweep, delay: 0 });
			}
		}
		const spinning = u >= 0 && u < 1; // a tugged kite spins in silence
		const gliding = k !== held && k.releasedAt >= 0 && Math.hypot(k.ox * w, k.oy * h) > unit() * 0.6; // on its way home after being let go
		// (on the way up the last, small stretch is silent, or one run too many is heard)
		if ((gone < 0.72 || gliding) && !k.far && !dragged && !spinning && f.t >= k.flutterAt) {
			k.flutterAt = f.t + FLUTTER_EVERY;
			const near = clamp((s / unit()) ** 2, 0.12, 1.3) * (gone < 1 ? 1 - 0.7 * gone : 1);
			f.fx({ kind: 'flutter', pan: clamp((x / w - 0.5) * 1.6, -1, 1), size: k.size, loud: near, delay: 0 });
		}
		k.rot = rot;
		const grown = 0.35 + 0.65 * up;
		const knot = knotFor(k, s, ax - x, ay - y, rot);
		const kx = x + (knot[0] * narrow * Math.cos(rot) - knot[1] * long * Math.sin(rot)) * grown;
		const ky = y + (knot[0] * narrow * Math.sin(rot) + knot[1] * long * Math.cos(rot)) * grown;
		ctx.save();
		if (k.far) ctx.globalAlpha = 0.85; // a little into the haze
		ctx.translate(x, y);
		ctx.rotate(rot);
		ctx.scale(grown * narrow, grown * long);
		drawBody(ctx, k, s, grown, knot, colourful);
		ctx.restore();
		// the flying line: from the roof to the knot, nearly taut; drawn over the paper, as the knot is on the near side of it
		k.line = [ax, ay, (ax + kx) / 2 + windX * 18 + pulse * 26 + gust.dir * puff * GUST_PUSH * size, (ay + ky) / 2 + 14 + pulse * 18, kx, ky]; // the string bellies with the gust
		ctx.strokeStyle = threadOf(k);
		ctx.lineWidth = THREAD_WIDTH;
		ctx.globalAlpha = k.far && k !== held ? farThread(k) : 1; // high up they are too far off for a string to be seen
		ctx.beginPath();
		ctx.moveTo(ax, ay);
		ctx.quadraticCurveTo(k.line[2], k.line[3], kx, ky);
		ctx.stroke();
		ctx.globalAlpha = 1;
	};

	/** A kite flying off: its owner lets out more string, so it climbs a little, grows small and is lost to sight. */
	const drawLeaving = (ctx: CanvasRenderingContext2D, q: { kite: Kite; at: number }, f: Frame, colourful: boolean) => {
		const k = q.kite;
		const u = clamp((f.t - q.at) / LEAVE_SECONDS, 0, 1);
		const away = f.calm ? 0 : ease(u); // reduced motion: it only fades where it is
		const s = k.s * (1 - 0.86 * away);
		const x = k.x + (windX >= 0 ? 1 : -1) * w * 0.05 * away;
		const y = k.y - Math.max(0, k.y - h * 0.07) * 0.6 * away;
		const rot = k.rot * (1 - away) + Math.sin(u * 9) * 0.12 * away;
		const knot = knotFor(k, s, k.line[0] - x, k.line[1] - y, rot);
		const kx = x + knot[0] * Math.cos(rot) - knot[1] * Math.sin(rot);
		const ky = y + knot[0] * Math.sin(rot) + knot[1] * Math.cos(rot);
		ctx.save();
		ctx.globalAlpha = clamp((1 - u) / 0.3, 0, 1);
		ctx.translate(x, y);
		ctx.rotate(rot);
		drawBody(ctx, k, s, 1, knot, colourful);
		ctx.restore();
		// the string is lost to sight well before the kite is
		ctx.strokeStyle = threadOf(k);
		ctx.lineWidth = THREAD_WIDTH;
		ctx.globalAlpha = clamp(1 - u / 0.6, 0, 1);
		ctx.beginPath();
		ctx.moveTo(k.line[0], k.line[1]);
		ctx.quadraticCurveTo((k.line[0] + kx) / 2 + windX * 18, (k.line[1] + ky) / 2 + 14, kx, ky);
		ctx.stroke();
		ctx.globalAlpha = 1;
	};

	/** A point on a flying line, u from the roof (0) to the knot (1). */
	const onLine = (l: number[], u: number): [number, number] => [
		(1 - u) * (1 - u) * l[0] + 2 * u * (1 - u) * l[2] + u * u * l[4],
		(1 - u) * (1 - u) * l[1] + 2 * u * (1 - u) * l[3] + u * u * l[5],
	];

	/** The kite whose thread passes under the pointer, and how far along the thread. */
	const threadAt = (x: number, y: number) => {
		let found: { kite: Kite; u: number } | null = null;
		let near = 10;
		for (const kite of list) {
			if (kite.far) continue;
			for (let i = 1; i < 40; i++) {
				const [px, py] = onLine(kite.line, i / 40);
				const d = Math.hypot(px - x, py - y);
				if (d < near) [found, near] = [{ kite, u: i / 40 }, d];
			}
		}
		return found;
	};

	/** The thread parts at u: the kite is loose, the lower piece drops to the roofs, the upper piece trails from the knot. */
	const cut = (kite: Kite, u: number, t: number) => {
		list.splice(list.indexOf(kite), 1);
		if (kite.visitor >= 0) gone[kite.visitor] = t + RETURN_AFTER;
		const lower = Array.from({ length: 17 }, (_, i) => onLine(kite.line, (u * i) / 16));
		const upper = Array.from({ length: 17 }, (_, i) => onLine(kite.line, 1 - ((1 - u) * i) / 16)); // from the knot down
		loose.push({ kite, at: t, x: kite.x, y: kite.y, s: kite.s, rot: kite.rot, dir: windX >= 0 ? 1 : -1, lower, upper });
	};

	const strand = (ctx: CanvasRenderingContext2D, pts: [number, number][]) => {
		ctx.beginPath();
		ctx.moveTo(pts[0][0], pts[0][1]);
		for (const [px, py] of pts) ctx.lineTo(px, py);
		ctx.stroke();
	};

	const drawLoose = (ctx: CanvasRenderingContext2D, c: Loose, f: Frame, colourful: boolean) => {
		const age = f.t - c.at;
		const calm = f.calm ? 0.4 : 1;
		const fade = clamp((CUT_SECONDS - age) / 2, 0, 1);
		// carried off downwind and into the distance in arcs: lowest in the middle of each swing, lifting at either end
		const swing = Math.sin(age * CUT_SWING);
		const rock = swing * ease(age);
		const far = Math.max(0.3, 1 - age / (CUT_SECONDS * 1.2));
		const x = c.x + c.dir * CUT_DRIFT * age + rock * CUT_SWAY * c.s * far * calm;
		const y = c.y - 20 * ease(age) + CUT_FALL * Math.max(0, age - 0.6) - swing * swing * ease(age) * c.s * 0.8 * far * calm;
		// it levels out, tipping one way and the other with the swing, and lies over until it is seen nearly edge on
		const rot = c.rot * (1 - ease(age)) + rock * 0.45 * calm;
		const flat = 1 - CUT_FLAT * ease(age / 1.2) * (1 - 0.25 * Math.abs(rock));
		const s = c.s * far;
		const knot = knotFor(c.kite, s, -c.dir * 0.3, 1, rot);
		const kx = x + knot[0] * Math.cos(rot) - knot[1] * flat * Math.sin(rot);
		const ky = y + knot[0] * Math.sin(rot) + knot[1] * flat * Math.cos(rot);
		ctx.strokeStyle = threadOf(c.kite);
		ctx.lineWidth = THREAD_WIDTH;
		// the lower piece: the loose end falls fastest, the whole of it settles onto the roof and goes
		if (age < 3.5 && !c.kite.far) {
			ctx.globalAlpha = clamp((3.5 - age) / 1.2, 0, 1);
			strand(ctx, c.lower.map(([px, py], i) => {
				const free = i / 16;
				return [px + Math.sin(age * 3 + i * 0.5) * 9 * free * calm, Math.min(roofAt(px) + 4, py + 210 * age * age * free)];
			}));
		}
		// the upper piece: it eases from the taut line into a hanging tail that sways, more toward its end
		const hang = ease(age / 1.2);
		ctx.globalAlpha = fade;
		ctx.save();
		ctx.translate(x, y);
		ctx.rotate(rot);
		ctx.scale(1, flat);
		drawBody(ctx, c.kite, s, 1, knot, colourful);
		ctx.restore();
		ctx.strokeStyle = threadOf(c.kite);
		ctx.lineWidth = THREAD_WIDTH;
		const length = Math.min(s * 7, Math.hypot(c.upper[16][0] - c.upper[0][0], c.upper[16][1] - c.upper[0][1]));
		ctx.globalAlpha = c.kite.far ? fade * farThread(c.kite) : fade;
		strand(ctx, c.upper.map(([px, py], i) => {
			const v = i / 16;
			const tx = kx - c.dir * v * v * length * 0.35 + Math.sin(age * 2.4 - v * 4) * v * s * 0.7 * calm;
			const ty = ky + v * length * 0.9;
			const sx = kx + (px - c.upper[0][0]) * far;
			const sy = ky + (py - c.upper[0][1]) * far;
			return [sx + (tx - sx) * hang, sy + (ty - sy) * hang];
		}));
		ctx.globalAlpha = 1;
	};

	const startFestival = (t: number) => {
		clicks = 0;
		refillAt = -1;
		for (const k of list) k.rest = -1;
		festival = { at: t, next: t, cutAt: t, dartAt: t + 3, launchAt: t, areas: w < 600 ? [null] : [null, null], openAt: [t + 3, t + rnd(6, 8)] }; // out of step from the start
	};

	/**
	 * A far kite goes up. Its height is leaning toward the roofs, as a real sky is thickest low down; along that height it takes
	 * the emptiest of a few places tried, so that nothing bunches.
	 */
	const launchFar = (t: number) => {
		const low = (h - band * 0.75) / h; // some fly just above the roofs, partly hidden by the nearest ones
		const mid = list.filter((k) => k.far && k.size >= MID_SIZE).length < (w < 600 ? FESTIVAL_MID_PHONE : FESTIVAL_MID);
		// half the medium ones fly low, over the town, and the rest higher up (every other one, so it is never left to chance); the specks are thickest just above the buildings, with only a few near the top and a handful below the rooflines
		const sky = skyBottom() / h; // as a part of the height, down to the lowest a kite flies
		const lowOnes = list.filter((k) => k.far && k.size >= MID_SIZE && k.hy > sky * 0.62).length;
		const highOnes = list.filter((k) => k.far && k.size >= MID_SIZE && k.hy <= sky * 0.62).length;
		const under = !mid && list.filter((k) => k.far && k.size < MID_SIZE && k.hy * h > skylineAt(k.hx * w)).length < (w < 600 ? UNDER_PHONE : UNDER);
		const height = Math.random() ** 2.6; // mostly near nothing: close above the buildings
		const midY = mid ? sky * (lowOnes <= highOnes ? rnd(0.72, 0.94) : rnd(0.28, 0.54)) : 0;
		const depth = rnd(0.4, 1.6);
		/** The height of a new one at x, as a part of the height. */
		const at = (x: number) => {
			if (mid) return midY;
			const roof = skylineAt(x * w);
			if (under) return Math.min(low, (roof + depth * unit()) / h);
			return (roof - unit() * 0.4 - (roof - unit() * 0.4 - h * 0.1) * height) / h;
		};
		let hx = 0.5;
		let bestGap = -1;
		for (let i = 0; i < 6; i++) {
			const x = rnd(0.03, 0.97);
			const gap = Math.min(1e9, ...list.map((k) => Math.hypot((k.hx - x) * w, (k.hy - at(x)) * h)));
			if (gap > bestGap) [hx, bestGap] = [x, gap];
		}
		const kite = makeKite(hx, at(hx), t, true);
		kite.anchor = clamp(hx + rnd(-0.2, 0.2), 0.02, 0.98);
		if (!mid) list.unshift(kite); // behind everything
		else {
			kite.size = rnd(MID_SIZE, MID_SIZE + 0.1);
			const near = list.findIndex((k) => !k.far);
			list.splice(near < 0 ? list.length : near, 0, kite); // in front of the specks, behind the near ones
		}
	};

	/** A kite shoots across to a new resting place, nose first, in strokes. */
	const dart = (k: Kite, hx: number, hy: number, t: number) => {
		k.born = -99;
		k.ox += k.hx - hx;
		k.oy += k.hy - hy;
		k.hx = hx;
		k.hy = hy;
		k.releasedAt = t - TURN_SECONDS * 0.6;
	};

	/** Two near kites go for each other: each heads to the far side of the other's thread, so that the two must cross. */
	const startDuel = (a: Kite, b: Kite, area: Area, t: number): Duel => {
		const [left, right] = a.anchor <= b.anchor ? [a, b] : [b, a];
		const u = unit();
		const mx = area.x * w;
		const my = clamp(area.y * h, h * 0.18, skyBottom() - u * 3);
		// the two threads meet the roofs on either side of the area, not so far apart that they reach into the other one
		const apart = w < 600 ? 0.5 : clamp(right.anchor - left.anchor, 0.22, 0.3);
		const middle = clamp(area.x, apart / 2 + 0.03, 0.97 - apart / 2);
		const side = (kite: Kite, dir: number) => ({ kite, dir, hx: (mx + dir * u * 2.6) / w, hy: (my + dir * u * 0.5) / h, anchor: middle - (dir * apart) / 2 });
		const sides = [side(left, 1), side(right, -1)];
		for (const q of sides) dart(q.kite, q.hx, q.hy, t);
		return { at: t, sides };
	};

	const stepDuel = (area: Area, f: Frame) => {
		const duel = area.duel;
		if (!duel) return;
		// the visitor has taken one of them, or cut it: the fight is off
		if (duel.sides.some((q) => q.kite === held || !list.includes(q.kite))) {
			area.duel = null;
			return;
		}
		const age = f.t - duel.at;
		const reach = unit() * 0.9 * ease((age - DUEL_CLOSE) / 0.4);
		for (const q of duel.sides) {
			q.hx += area.vx * f.dt; // the fight drifts with its area
			q.hy += area.vy * f.dt;
			q.kite.anchor += (q.anchor - q.kite.anchor) * (1 - Math.exp(-f.dt / 0.4));
			q.kite.hx = q.hx + (q.dir * Math.sin(age * 9) * reach) / w;
			q.kite.hy = q.hy + (q.dir * Math.sin(age * 6.3) * reach * 0.6) / h;
		}
		if (age < DUEL_CLOSE + DUEL_SAW) return;
		const lost = Math.random() < 0.5 ? 0 : 1;
		const loser = duel.sides[lost].kite;
		const winner = duel.sides[1 - lost].kite;
		cut(loser, crossing(loser, winner)?.a ?? 0.6, f.t);
		winner.tugAt = f.t; // a victory spin
		winner.tugDir = 1;
		f.fx({ kind: 'snip', pan: clamp((winner.x / w - 0.5) * 1.6, -1, 1), size: loser.size, delay: 0 });
		area.duel = null;
		area.left--;
		area.duelAt = f.t + DUEL_EVERY * (w < 600 ? rnd(0.6, 1.1) : rnd(0.8, 1.4));
	};

	/** A new fight area, well away from the other one if there is one. */
	const openArea = (other: Area | null, t: number): Area => {
		let x = rnd(0.2, 0.8);
		for (let i = 0; other && Math.abs(x - other.x) < AREA_APART && i < 20; i++) x = rnd(0.2, 0.8);
		if (other && Math.abs(x - other.x) < AREA_APART) x = other.x < 0.5 ? 0.8 : 0.2;
		const way = () => (Math.random() < 0.5 ? -1 : 1);
		return { x, y: rnd(0.24, 0.48), vx: way() * rnd(0.008, 0.016), vy: way() * rnd(0.003, 0.007), duel: null, duelAt: t + rnd(0.3, 1.5), left: Math.random() < 0.5 ? 1 : 2 };
	};

	/** Too late in the show to start anything new. */
	const tooLate = (t: number) => !festival || t - festival.at >= FESTIVAL_SECONDS - FIGHTS_END;

	/** The areas drift, fight, go quiet and open again somewhere else. */
	const stepAreas = (f: Frame, free: Kite[]) => {
		if (!festival) return;
		const areas = festival.areas;
		for (let i = 0; i < areas.length; i++) {
			let area = areas[i];
			if (!area) {
				if (f.t < festival.openAt[i] || tooLate(f.t)) continue;
				area = areas[i] = openArea(areas[1 - i] ?? null, f.t);
			}
			// a gentle drift, turning back before the edges
			area.x += area.vx * f.dt;
			area.y += area.vy * f.dt;
			if (area.x < 0.18 || area.x > 0.82) area.vx = Math.abs(area.vx) * (area.x < 0.5 ? 1 : -1);
			if (area.y < 0.22 || area.y > 0.52) area.vy = Math.abs(area.vy) * (area.y < 0.37 ? 1 : -1);
			stepDuel(area, f);
			if (area.duel) continue;
			if (area.left <= 0) {
				areas[i] = null;
				festival.openAt[i] = f.t + rnd(AREA_REST[0], AREA_REST[1]);
			} else if (f.t >= area.duelAt && free.length > 1 && !tooLate(f.t)) {
				// the two free kites nearest to it take each other on, so that none races across the sky to join
				const far = (k: Kite) => Math.hypot(k.x - area!.x * w, k.y - area!.y * h);
				free.sort((p, q) => far(p) - far(q));
				const [p, q] = free.splice(0, 2);
				area.duel = startDuel(p, q, area, f.t);
			}
		}
	};

	/** What the near kites do during the festival: fight, dart about, and new ones go up in place of those cut. */
	const stepNear = (f: Frame, age: number) => {
		if (!festival) return;
		if (age >= FESTIVAL_SECONDS - FIGHTS_END) {
			stepAreas(f, []); // fights already under way are seen through
			return;
		}
		const near = list.filter((k) => !k.far);
		if (near.length < usual() && f.t >= festival.launchAt) {
			const [x, y] = clearSpot(rnd(0.1, 0.9) * w, rnd(0.14, 0.45) * h);
			list.push(makeKite(x / w, y / h, f.t));
			festival.launchAt = f.t + 2.5;
		}
		if (f.calm) return; // reduced motion: no darting or fighting
		const busy = festival.areas.flatMap((a) => a?.duel?.sides.map((q) => q.kite) ?? []);
		const free = near.filter((k) => k !== held && !busy.includes(k) && f.t - k.born > LAUNCH_SECONDS && f.t - k.tugAt > TUG_SECONDS);
		const pick = () => free.splice(Math.floor(Math.random() * free.length), 1)[0];
		stepAreas(f, free);
		if (f.t >= festival.dartAt && free.length) {
			dart(pick(), rnd(0.08, 0.92), rnd(0.14, skyBottom() / h), f.t);
			festival.dartAt = f.t + rnd(1.5, 3.5);
		}
	};

	const stepFestival = (f: Frame) => {
		if (!festival) return;
		const age = f.t - festival.at;
		const full = Math.round((w < 600 ? FESTIVAL_PHONE : FESTIVAL_KITES) * (f.calm ? 0.6 : 1));
		const far = list.filter((k) => k.far);
		if (age < FESTIVAL_THIN) {
			const wanted = Math.ceil(full * Math.min(1, age / FESTIVAL_BUILD));
			for (let i = far.length; i < wanted; i++) launchFar(f.t);
		}
		if (age >= FESTIVAL_SECONDS || (age >= FESTIVAL_THIN && (!far.length || !list.length))) {
			for (const a of festival.areas) if (a) a.duel = null;
			for (const k of far) if (k !== held) cut(k, rnd(0.45, 0.85), f.t);
			festival = null;
			settle(f.t);
			if (list.length < usual()) refillAt = f.t + EMPTY_SECONDS;
			return;
		}
		stepNear(f, age);
		// the sky empties gently: a few at first, more in the middle, the last ones singly
		if (age >= FESTIVAL_THIN && f.t >= festival.cutAt) {
			const left = Math.round(full * (1 - ease((age - FESTIVAL_THIN) / (FESTIVAL_SECONDS - 3 - FESTIVAL_THIN))));
			const spare = far.filter((k) => k !== held && list.includes(k));
			if (spare.length > left) {
				cut(spare[Math.floor(Math.random() * spare.length)], rnd(0.45, 0.85), f.t);
				festival.cutAt = f.t + rnd(0.2, 0.6);
			}
		}
		if (f.t < festival.next || age < 2) return;
		const free = list.filter((k) => k.far && k !== held && f.t - k.born > FAR_RISE && f.t - k.tugAt > TUG_SECONDS && k.releasedAt < 0);
		const k = free[Math.floor(Math.random() * free.length)];
		const thinning = age >= FESTIVAL_THIN;
		festival.next = f.t + rnd(0.08, 0.2) * (f.calm ? 2.5 : 1);
		if (!k) return;
		const what = Math.random();
		// only the distant ones are cut by the others: the near ones stay for the visitor
		if (!thinning && what < 0.15) cut(k, rnd(0.45, 0.85), f.t);
		else if (what < 0.55 || f.calm) {
			k.tugAt = f.t; // a tug: a loop and a spin
			k.tugDir = Math.random() < 0.5 ? 1 : -1;
		} else if (k.size < MID_SIZE) {
			// a speck darts only a little way, one to two of a near kite's half-heights: far off, a long dash looks unnatural
			const step = (Math.random() < 0.5 ? -1 : 1) * rnd(1, 2) * unit();
			const nx = clamp(k.hx + step / w, 0.04, 0.96);
			// one that is above the buildings stays above them, and one below stays below
			const roof = skylineAt(nx * w);
			const below = k.hy * h > skylineAt(k.hx * w);
			const ny = clamp(k.hy * h + rnd(-0.5, 0.5) * unit(), below ? roof + unit() * 0.4 : h * 0.08, below ? roof + unit() * 1.6 : roof - unit() * 0.4);
			dart(k, nx, ny / h, f.t);
		} else {
			// mostly sideways, so that the sky stays thickest low down
			dart(k, clamp(k.hx + rnd(-0.25, 0.25), 0.04, 0.96), clamp(k.hy + rnd(-0.05, 0.05), 0.08, (h - band * 0.75) / h), f.t);
		}
	};

	/**
	 * After the festival the sky is put in order. The near kites glide to evenly spaced places, keeping their order from left to
	 * right so that each takes the place nearest to it. Every rooftop end goes the same short step to the right of its kite, so
	 * no two threads can cross. A kite in the visitor's hand is left alone.
	 */
	const settle = (t: number) => {
		const near = list.filter((k) => !k.far && k !== held).sort((a, b) => a.hx - b.hx);
		near.forEach((k, i) => {
			const x = 0.1 + (0.8 * (i + 0.5)) / near.length;
			dart(k, x, i % 2 ? 0.42 : 0.25, t);
			k.rest = x + THREAD_STEP;
		});
	};

	/** The rooftop ends slide to where settle() put them. */
	const slideStrings = (dt: number) => {
		for (const k of list) {
			if (k.rest < 0) continue;
			k.anchor += (k.rest - k.anchor) * (1 - Math.exp(-dt / DRIFT_BACK));
			if (Math.abs(k.rest - k.anchor) < 0.002) k.rest = -1;
		}
	};

	/** The middle of the widest stretch of sky with no kite in it, as a part of the width. */
	const widestGap = () => {
		const xs = [0.06, ...list.map((k) => k.hx).sort((a, b) => a - b), 0.94];
		let best = 0;
		for (let i = 1; i < xs.length - 1; i++) if (xs[i + 1] - xs[i] > xs[best + 1] - xs[best]) best = i;
		return (xs[best] + xs[best + 1]) / 2;
	};

	/** After the festival: the usual kites go up again, one at a time. */
	const refill = (t: number) => {
		if (refillAt < 0 || t < refillAt) return;
		if (list.length >= usual()) {
			refillAt = -1;
			return;
		}
		const x = widestGap();
		const kite = makeKite(x, rnd(0.18, 0.45), t);
		kite.anchor = x + THREAD_STEP;
		list.push(kite);
		refillAt = t + 1.2;
	};

	/**
	 * Where do these two kites' threads cross? As how far along each, or null. Only what can be seen counts: a crossing down
	 * among the roofs does not.
	 */
	const crossing = (a: Kite, b: Kite) => {
		const N = 24;
		for (let i = 0; i < N; i++) {
			const [ax, ay] = onLine(a.line, i / N), [bx, by] = onLine(a.line, (i + 1) / N);
			for (let j = 0; j < N; j++) {
				const [cx, cy] = onLine(b.line, j / N), [dx, dy] = onLine(b.line, (j + 1) / N);
				const den = (bx - ax) * (dy - cy) - (by - ay) * (dx - cx);
				if (!den) continue;
				const p = ((cx - ax) * (dy - cy) - (cy - ay) * (dx - cx)) / den;
				const q = ((cx - ax) * (by - ay) - (cy - ay) * (bx - ax)) / den;
				if (p >= 0 && p <= 1 && q >= 0 && q <= 1 && ay + (by - ay) * p < h - band) return { a: (i + p) / N, b: (j + q) / N };
			}
		}
		return null;
	};
	const against = (a: Kite) => new Set(list.filter((b) => b !== a && !b.far && crossing(a, b)));

	/** The held kite's thread runs across another's: one of the two is cut where they meet. Which is luck. */
	const checkStrike = (f: Frame) => {
		if (!held || f.t - held.movedAt > 0.4) return;
		const now = against(held);
		const hit = [...now].find((k) => !touching.has(k));
		touching = now;
		if (!hit || f.t < strikeAfter) return;
		strikeAfter = f.t + 0.7;
		const pan = clamp((held.x / w - 0.5) * 1.6, -1, 1);
		const at = crossing(held, hit)!;
		if (Math.random() < 0.5) cut(hit, at.b, f.t);
		else {
			cut(held, at.a, f.t);
			held = null;
		}
		f.fx({ kind: 'snip', pan, size: 0.5, delay: 0 });
	};

	/** Where each visitor flies, as parts of the width and height: spread out, so that each can be seen whole. */
	const slot = (i: number): [number, number] =>
		[[0.09, 0.25], [0.2, 0.47], [0.3, 0.19], [0.4, 0.45], [0.59, 0.45], [0.68, 0.19], [0.76, 0.46], [0.86, 0.25]][i] as [number, number];
	/** On a phone there are only as many places as visitors up at once; the patang has the middle. */
	const PHONE_PLACES: [number, number][] = [[0.2, 0.23], [0.8, 0.25], [0.22, 0.48], [0.78, 0.47]];
	const troupe = () => (w < 600 ? PHONE_VISITORS : VISITORS.length); // how many visitors are up at once

	const sendOff = (k: Kite, t: number) => {
		if (k === held) held = null;
		list.splice(list.indexOf(k), 1);
		leaving.push({ kite: k, at: t });
	};

	/** To the kites of the world, or back to the patangs. */
	const setWorld = (on: boolean) => {
		if (on === world) return;
		world = on;
		plane = null;
		festival = null;
		refillAt = -1;
		clicks = 0;
		if (on) {
			for (const k of list.filter((q) => q.far)) list.splice(list.indexOf(k), 1);
			// the patang that stays moves to the middle, out of the visitors' way
			const stay = list.slice(-PATANGS_KEPT || list.length);
			for (const k of list.slice()) if (!stay.includes(k)) sendOff(k, now);
			for (const k of stay) dart(k, 0.5, w < 600 ? 0.35 : 0.28, now);
			gone = VISITORS.map(() => 0);
			arrived = 0;
			visitAt = now + 1;
			// a new draw each time
			queue = VISITORS.map((_, i) => [Math.random(), i]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
			swapAt = now + SWAP_EVERY;
		} else {
			for (const k of list.slice()) if (k.visitor >= 0) sendOff(k, now);
			refillAt = now + 1.5;
		}
	};

	/** While the world is here: whoever is missing goes up, one at a time. */
	const stepWorld = (t: number) => {
		if (!world) return;
		const phone = w < 600;
		const visiting = list.filter((k) => k.visitor >= 0); // the longest up first
		// on a phone, every so often one makes way for one that has been waiting
		if (phone && visiting.length >= troupe() && t >= swapAt) {
			const oldest = visiting.find((k) => k !== held);
			if (oldest) {
				sendOff(oldest, t);
				swapAt = t + SWAP_EVERY;
				visitAt = t + 1.5;
				return;
			}
		}
		if (t < visitAt) return;
		const up = new Set(list.map((k) => k.visitor));
		const waiting = (i: number) => !up.has(i) && t >= gone[i];
		const next = visiting.length >= troupe() ? -1 : ((phone ? queue.find(waiting) : VISITORS.findIndex((_, i) => waiting(i))) ?? -1);
		const patangs = list.filter((k) => k.visitor < 0).length;
		if (next >= 0) {
			// to the back of the queue, so that all of them get a turn
			queue = [...queue.filter((i) => i !== next), next];
			// on a phone, whichever place is emptiest
			const clear = ([px, py]: [number, number]) => Math.min(Infinity, ...visiting.map((k) => Math.hypot((k.hx - px) * w, (k.hy - py) * h)));
			const [hx, hy] = phone ? PHONE_PLACES.reduce((best, p) => (clear(p) > clear(best) ? p : best)) : slot(next);
			const kite = makeKite(hx, hy, t);
			Object.assign(kite, { riseSpin: false, visitor: next, design: 0, shape: 0, size: (phone ? 1.05 : 1.4) * VISITORS[next].scale });
			list.push(kite);
			arrived = Math.min(troupe(), arrived + 1);
		} else if (patangs < PATANGS_KEPT) list.push(makeKite(0.5, phone ? 0.35 : 0.28, t));
		else return;
		visitAt = t + ARRIVE_EVERY;
	};

	/** The plane and its banner, from one side of the sky to the other. */
	const flyPlane = (f: Frame, colourful: boolean) => {
		if (!plane) return;
		const age = f.t - plane.at;
		const long = planeLength(f.ctx);
		const last = f.calm ? PLANE_STILL : (w + long) / PLANE_SPEED;
		if (age >= last) {
			plane = null;
			return;
		}
		const x = f.calm ? (w + long) / 2 : age * PLANE_SPEED;
		f.ctx.save();
		if (f.calm) f.ctx.globalAlpha = clamp(Math.min(age, last - age), 0, 1);
		drawPlane(f.ctx, x, clamp(h * (w < 600 ? 0.2 : 0.16), 130, 220), f.t, f.calm, (hex) => (colourful ? hex : grey(hex)));
		f.ctx.restore();
		// heard softest as it comes and goes
		const across = clamp(x / w, 0, 1);
		f.fx({ kind: 'plane', pan: (across - 0.5) * 1.6, size: 0.5, loud: 0.35 + 0.65 * Math.sin(Math.PI * across), delay: 0 });
	};

	const kiteAt = (x: number, y: number) => {
		for (let i = list.length - 1; i >= 0; i--) {
			const k = list[i];
			const s = Math.max(k.s, k.far ? 18 : 24); // small ones, far off or flown high, are still easy to catch with a finger
			if (Math.abs(x - k.x) / (s * SHAPES[k.shape].wide) + Math.abs(y - k.y) / s < 1.35) return k;
		}
		return null;
	};

	return {
		name: 'Patangs at dusk',
		gestures: { click: 'custom', wheel: 'custom', drag: true },
		reset(ctx: CanvasRenderingContext2D, width: number, height: number, _palette: Palette) {
			const first = !list.length;
			if (!high.length) {
				const mirror = Math.random() < 0.5; // which side is the lonely one
				const sizes = [...HIGH_SIZES].sort(() => Math.random() - 0.5);
				// low enough to be clear of the page's header
				high = HIGH_PLACES.map((place, i) => {
					const x = place + rnd(-0.06, 0.06);
					const design = Math.floor(rnd(0, GUDDI));
					return { x: mirror ? 1 - x : x, y: width < 600 ? rnd(0.21, 0.32) : rnd(0.13, 0.27), size: sizes[i], paper: design === 1 ? MANGAL_PAPER : Math.floor(rnd(0, MANGAL_PAPER)), design, shape: Math.floor(rnd(0, KINKED)), phase: rnd(0, 6.28) };
				});
			}
			w = width;
			h = height;
			band = w < 600 ? 340 : clamp(h * 0.27, 190, 300); // tall enough that the name, controls and footer sit on the dark roofs (a phone's footer is taller)
			buildTown();
			if (first) {
				const narrow = w < 600;
				const spots = narrow
					? [[0.28, 0.24], [0.72, 0.34], [0.45, 0.46]]
					: [[0.15, 0.3], [0.33, 0.18], [0.51, 0.34], [0.69, 0.2], [0.86, 0.32]];
				for (const [hx, hy] of spots) list.push(makeKite(hx, hy));
				list.sort((a, b) => a.size - b.size);
			}
			ctx.clearRect(0, 0, w, h);
		},
		draw(f: Frame) {
			now = f.t;
			// the breeze: it blows toward the pointer's side; with no pointer it wanders
			const tx = f.pointerIn ? clamp((f.px / w - 0.5) * 2, -1, 1) : 0.25 + Math.sin(f.t * 0.13) * 0.35;
			const ty = f.pointerIn ? clamp((f.py / h - 0.45) * 1.4, -1, 1) : Math.sin(f.t * 0.21) * 0.2;
			const k = 1 - Math.exp(-f.dt / 1.2);
			windX += (tx - windX) * k;
			windY += (ty - windY) * k;
			// let go, a kite glides back to where the wind had it
			const keep = Math.exp(-f.dt / DRIFT_BACK);
			for (const kite of list) {
				if (kite === held || (kite.releasedAt >= 0 && f.t - kite.releasedAt < TURN_SECONDS)) continue;
				let burst = 1;
				if (kite.releasedAt >= 0 && !f.calm) burst = 3 * (1 - (((f.t - kite.releasedAt - TURN_SECONDS) / STROKE_SECONDS) % 1)) ** 2; // averages 1
				kite.ox *= keep ** burst;
				kite.oy *= keep ** burst;
			}
			const colourful = f.palette.tip !== '#ffffff';
			night += ((world ? 1 : 0) - night) * (1 - Math.exp(-f.dt / NIGHTFALL));
			if (!f.calm) townClock = f.t;
			lights += ((world ? arrived / troupe() : 0) - lights) * (1 - Math.exp(-f.dt / 2));
			// the sound: the wind follows the breeze
			if (f.t - breezeAt > 0.25) {
				breezeAt = f.t;
				// and swells with a gust, moving across as the gust does
				const u = (f.t - gust.at) / (GUST_CROSS + GUST_SECONDS);
				const swell = !f.calm && u > 0 && u < 1 ? Math.sin(Math.PI * u) ** 2 : 0;
				const pan = windX * 0.6 * (1 - swell) + gust.dir * (2 * u - 1) * swell;
				f.fx({ kind: 'breeze', pan: swell ? pan : windX * 0.6, size: Math.min(1, Math.hypot(windX, windY)) + GUST_SWELL * swell, delay: 0 });
			}
			if (f.t >= gustNext) {
				gust = { at: f.t, dir: windX >= 0 ? 1 : -1 };
				gustNext = f.t + rnd(GUST_EVERY[0], GUST_EVERY[1]);
			}
			stepFestival(f);
			refill(f.t);
			slideStrings(f.dt);
			stepWorld(f.t);
			airTime = f.calm ? null : f.t;
			drawSky(f.ctx, colourful);
			drawHigh(f.ctx, f, colourful);
			drawTown(f.ctx, 0, colourful);
			drawTown(f.ctx, 1, colourful);
			drawWires(f.ctx, colourful);
			// cut kites are drawn first, under everything that is still on a string
			loose = loose.filter((c) => f.t - c.at < CUT_SECONDS);
			for (const c of loose) drawLoose(f.ctx, c, f, colourful);
			leaving = leaving.filter((q) => f.t - q.at < LEAVE_SECONDS);
			for (const q of leaving) drawLeaving(f.ctx, q, f, colourful);
			for (const kite of list) drawKite(f.ctx, kite, f, colourful);
			checkStrike(f);
			flyPlane(f, colourful);
			drawTown(f.ctx, 2, colourful);
		},
		click(x: number, y: number, f: Frame) {
			const hit = kiteAt(x, y);
			let again = false; // part of a quick run of clicks
			if (!festival && (hit || y <= skyBottom())) {
				again = f.t - clickedAt < CLICK_GAP;
				clicks = again ? clicks + 1 : 1;
				clickedAt = f.t;
				if (clicks >= FESTIVAL_CLICKS) {
					if (!world) return startFestival(f.t);
					clicks = 0;
					plane ??= { at: f.t };
					return;
				}
			}
			const pan = clamp((x / w - 0.5) * 1.6, -1, 1);
			if (hit) {
				if (hit.far) {
					// a distant kite has no thread worth aiming at: a click snaps it
					cut(hit, 0.7, f.t);
					f.fx({ kind: 'snip', pan, size: hit.size, delay: 0 });
				} else if (f.t - hit.tugAt >= TUG_SECONDS) {
					hit.tugAt = f.t;
					hit.tugDir = x < hit.x ? 1 : -1;
					f.fx({ kind: 'jingle', pan, size: hit.size, delay: 0 });
				}
				return;
			}
			const thread = threadAt(x, y);
			if (thread) {
				cut(thread.kite, thread.u, f.t);
				f.fx({ kind: 'snip', pan, size: thread.kite.size, delay: 0 });
				return;
			}
			// during the festival the sky is busy enough; and in a quick run only the first click sends a kite up
			if (world || festival || again || y > skyBottom()) return;
			// the sky is full: the kite that has been up the longest flies off
			if (list.length >= MAX_KITES) leaving.push({ kite: list.shift()!, at: f.t });
			const [nx, ny] = clearSpot(x, y);
			list.push(makeKite(clamp(nx / w, 0.05, 0.95), clamp(ny / h, 0.1, 0.8), f.t));
		},
		drag(dx: number, dy: number, f: Frame, fromKey?: boolean) {
			if (fromKey) {
				windX = clamp(windX + dx / 90, -1, 1);
				windY = clamp(windY + dy / 90, -1, 1);
				return;
			}
			if (!held) return;
			held.born = -99;
			held.releasedAt = -99;
			held.movedAt = f.t;
			moved += Math.hypot(dx, dy);
			held.ox = clamp(held.hx + held.ox + dx / w, 0.04, 0.96) - held.hx;
			held.oy = clamp(held.hy + held.oy + dy / h, 0.08, skyBottom() / h) - held.hy;
		},
		press(x: number, y: number) {
			held = kiteAt(x, y); // taken hold of where the finger or pointer went down
			touching = held ? against(held) : new Set();
			grabbedAt = now;
			moved = speed = 0;
		},
		release() {
			if (held) held.releasedAt = now;
			held = null;
		},
		wheel() {},
		applySetting(state: string) {
			if (state === 'on') loadBannerFont();
			setWorld(state === 'on');
		},
		nameAt(x: number, y: number) {
			const hit = kiteAt(x, y);
			if (hit && hit.visitor >= 0) return `${VISITORS[hit.visitor].name}, ${VISITORS[hit.visitor].country}`;
			return hit ? DESIGNS[hit.design] : null;
		},
	};
}
