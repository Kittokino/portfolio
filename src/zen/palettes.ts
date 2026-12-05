// Colours for the Zen page. Black and white is the default; the colour switch uses the palette
// of the month. These are the only colours on the site that sit outside the main palette
// (a recorded exception, see design-system.md 7.9).
//
// A palette is a near-black background and three stroke colours, plus one or two bright "tip" colours: a line is
// drawn in the tip colour (a bright, almost neon shade) when it is born, and fades through the
// stroke colours to near-white as it ages.

export interface Palette {
	name: string;
	bg: string;
	tip: string; // the first bright colour
	/** A second bright colour, for themes that use two. A theme may use up to as many colours as a palette has. */
	tip2?: string;
	colors: string[]; // mid tone, a second tone, then near-white
}

export const MONO: Palette = { name: 'Black and white', bg: '#000000', tip: '#ffffff', colors: ['#ffffff', '#d4d4d4', '#ffffff'] };

export const MONTHS: { name: string; palette: Palette }[] = [
	{ name: 'January', palette: { name: 'Ice', bg: '#03060a', tip: '#4df3ff', tip2: '#9a8bff', colors: ['#7fd8ee', '#a8d8ea', '#f2fbff'] } },
	{ name: 'February', palette: { name: 'Plum', bg: '#07040a', tip: '#ff5cf0', tip2: '#ffd23f', colors: ['#d98ae8', '#d9a7e8', '#fdf2ff'] } },
	{ name: 'March', palette: { name: 'Spring', bg: '#030804', tip: '#9dff4d', tip2: '#33e0c8', colors: ['#7fe08e', '#9be0a8', '#f4fff4'] } },
	{ name: 'April', palette: { name: 'Blossom', bg: '#0a0508', tip: '#ff7fb0', tip2: '#ffd23f', colors: ['#f29ab6', '#f4b6c9', '#fff3f7'] } },
	{ name: 'May', palette: { name: 'Marigold', bg: '#090703', tip: '#ffe14d', tip2: '#ff6f91', colors: ['#f2c14e', '#f6d27a', '#fffbe8'] } },
	{ name: 'June', palette: { name: 'Sea', bg: '#030809', tip: '#33ffd1', tip2: '#a78bfa', colors: ['#5fd6cf', '#6fd6d0', '#effffd'] } },
	{ name: 'July', palette: { name: 'Sun', bg: '#0a0603', tip: '#ffa733', tip2: '#ff4f7b', colors: ['#ff9f4f', '#ffb36b', '#fff4e8'] } },
	{ name: 'August', palette: { name: 'Coral', bg: '#0a0504', tip: '#ff6f5c', tip2: '#ffd23f', colors: ['#f08a7a', '#f09a8a', '#fff1ee'] } },
	{ name: 'September', palette: { name: 'Olive', bg: '#060803', tip: '#d6ff33', tip2: '#3fe0a8', colors: ['#bccf5e', '#c9d67a', '#fbffe8'] } },
	{ name: 'October', palette: { name: 'Ember', bg: '#0a0603', tip: '#ff8a1f', tip2: '#ff4f9a', colors: ['#e8883a', '#f0a15a', '#fff1e0'] } },
	{ name: 'November', palette: { name: 'Saffron and magenta', bg: '#03040c', tip: '#ffb52e', tip2: '#ff3fb4', colors: ['#ffd27a', '#ffc2e6', '#fff6e6'] } },
	{ name: 'December', palette: { name: 'Midnight gold', bg: '#04050a', tip: '#ffd633', tip2: '#6ad1ff', colors: ['#e0ae3a', '#ecc66a', '#fff8e0'] } },
];

export function rgba(hex: string, alpha: number): string {
	const n = parseInt(hex.slice(1), 16);
	return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

/** Blend two hex colours (0 gives a, 1 gives b) and return them with an alpha. */
export function mixRgba(a: string, b: string, t: number, alpha: number): string {
	const x = parseInt(a.slice(1), 16);
	const y = parseInt(b.slice(1), 16);
	const m = (s: number) => Math.round(((x >> s) & 255) * (1 - t) + ((y >> s) & 255) * t);
	return `rgba(${m(16)}, ${m(8)}, ${m(0)}, ${alpha})`;
}
