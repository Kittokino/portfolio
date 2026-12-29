// The music of each theme. A theme has one soundtrack, shared by all of its patterns.
import type { Soundtrack } from './score';

/** Kaleidoscope: a warm, slow pad and a few far-apart bell notes from a pentatonic scale (Eno-like). */
export const KALEIDOSCOPE: Soundtrack = {
	name: 'Kaleidoscope',
	scale: [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3],
	pad: { ratios: [1, 1, 1.5, 1.5, 2, 2], levels: [0.25, 0.25, 0.15, 0.15, 0.1, 0.1] },
	loops: [
		{ every: 26, octaves: [2, 4], level: 0.05 },
		{ every: 38, octaves: [4, 4, 8], level: 0.04 },
		{ every: 53, octaves: [1, 2], level: 0.06 },
	],
	first: [3, 11, 23],
	bell: { partials: [[1, 1], [2.76, 0.12]], decay: 6 },
	echo: { time: 0.71, feedback: 0.52, tone: 1700, send: 0.55 },
};

/**
 * The Geminids: no music. A faint hiss, like a radio receiver tuned between stations, and a short ping for each meteor
 * (radio meteor scatter: a meteor's ionised trail briefly reflects a distant transmitter). Made by the picture itself.
 */
export const GEMINIDS: Soundtrack = {
	name: 'Geminids',
	scale: [1],
	pad: { ratios: [], levels: [] },
	loops: [],
	first: [],
	bell: { partials: [[1, 1]], decay: 1 },
	echo: { time: 0.5, feedback: 0.2, tone: 2200, send: 0.1 },
	distant: true,
	hiss: true,
};

/** Kites: no music. A soft wind that follows the breeze on screen; the picture makes the paper, the pluck and the crowd. */
export const KITES: Soundtrack = {
	name: 'Kites',
	scale: [1],
	pad: { ratios: [], levels: [] },
	loops: [],
	first: [],
	bell: { partials: [[1, 1]], decay: 1 },
	echo: { time: 0.33, feedback: 0.18, tone: 1500, send: 0.2 },
	distant: true,
	breeze: true,
};

/**
 * Fireworks (changed 20 Nov 2026; first called Diwali): no music. A faint night-air bed, and distant fireworks made by the picture itself:
 * a muffled boom a little after each burst, crackles for the kamuro, the woosh of a rising spiral, and a deep boom
 * for the grand one. The pad, the bells and the raga were removed.
 */
export const FIREWORKS: Soundtrack = {
	name: 'Diwali',
	scale: [1],
	pad: { ratios: [], levels: [] },
	loops: [],
	first: [],
	bell: { partials: [[1, 1]], decay: 1 },
	echo: { time: 0.4, feedback: 0.14, tone: 1700, send: 0.1 }, // 22 Nov 2026: shorter (was time 0.45, feedback 0.22, send 0.14): about two repeats, not four
	distant: true,
};
