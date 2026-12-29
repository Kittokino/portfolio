// The themes of the Zen page. A theme (a "family") is up to ten patterns that share one soundtrack.
// Each visit shows one pattern of the month's theme, chosen at random (not the same one twice in a row).
//
// To add a pattern: write it in this folder (see kaleidoscope.ts and fireworks.ts) and add it to its family's list.
// To give a month a theme: put the family in `byMonth`.
import type { Theme, ThemeSetting } from '../engine';
import type { Soundtrack } from '../score';
import { FIREWORKS, GEMINIDS, KALEIDOSCOPE, KITES } from '../soundtracks';
import type { AboutContent } from '../about/types';
import { GEMINIDS_ABOUT } from '../about/geminids';
import { FIREWORKS_ABOUT } from '../about/fireworks';
import { KITES_ABOUT } from '../about/kites';
import { fireworks } from './fireworks';
import { geminids } from './geminids';
import { kites } from './kites';
import { kaleidoscope } from './kaleidoscope';
import { teaser } from './teaser';

export interface Family {
	id: string;
	/** The name shown above the controls. */
	name: string;
	/** A Wikipedia page for the name, if it has one (checked before it is added). */
	link?: string;
	/** A one-line fact, shown as the tooltip of the name. */
	fact: string;
	soundtrack: Soundtrack;
	patterns: Array<() => Theme>;
	/** Opens in colour (the visitor can still switch it off). Black and white is the default for every other theme. */
	colour?: boolean;
	/** A setting of the theme's own, shown as one more button in the control bar (the fireworks have wind). */
	setting?: ThemeSetting;
	/** The text of the "about this animation" window, opened from the theme's name. Without it the name links to `link`. */
	about?: AboutContent;
	/** A month still under construction: no animation, no sound or colour, just this message. */
	teaser?: string;
}

const kaleidoscopeFamily: Family = {
	id: 'kaleidoscope',
	name: 'Kaleidoscope',
	link: 'https://en.wikipedia.org/wiki/Kaleidoscope',
	fact: 'Sir David Brewster invented the kaleidoscope in 1816 and patented it in 1817.',
	soundtrack: KALEIDOSCOPE,
	patterns: [kaleidoscope],
};

const fireworksFamily: Family = {
	id: 'fireworks',
	name: 'Fireworks',
	link: 'https://en.wikipedia.org/wiki/Fireworks',
	// the line break (\n) shows in the browser's tooltip
	fact: "Missing Diwali? Here's some for you to feel closer to the action.\nBTW, did you know that aerial fireworks come in distinct patterns and have names for that. How many do you know of?",
	soundtrack: FIREWORKS,
		about: FIREWORKS_ABOUT, // the window opened from the name (a draft, 30 Nov 2026)
		colour: true, // decided 20 Nov 2026: the colours are what tell the kinds of firework apart
		// the paper lanterns (24 Nov 2026): on turns the fireworks off and lets a few lanterns drift (a click lets another go). This
		// replaced the wind setting (22 Nov 2026: Light, Strong with a wind sound, None); the Light wind stays in the model.
		setting: { id: 'lanterns', name: 'Lanterns', toggle: 'lanterns', states: [{ id: 'none', name: 'Off' }, { id: 'on', name: 'On' }] },
// one pattern for now: every burst in it is put together at random from traits, so no two are alike
	patterns: [() => fireworks()],
};

const geminidsFamily: Family = {
	id: 'geminids',
	name: 'Geminids',
	link: 'https://en.wikipedia.org/wiki/Geminids',
	// (the facts to check before launch: that 3200 Phaethon is an asteroid parent, and the names of Gemini's twin stars)
	fact: 'The Geminids come from an asteroid, 3200 Phaethon, not a comet, which is rare for a meteor shower. They seem to fly out of Gemini, the Twins. Can you find Castor and Pollux?',
	soundtrack: GEMINIDS,
	colour: true, // decided 20 Nov 2026, as for the fireworks
		about: GEMINIDS_ABOUT,
		// the flying saucers (24 Nov 2026): on or off, in place of the telescope (whose code stays in geminids.ts; its setting was
		// { id: 'telescope', name: 'Telescope', states: [{ id: 'none', name: 'None' }, { id: 'x10', name: '10×' }], escapes: true })
		setting: { id: 'saucers', name: 'Saucers', toggle: 'flying saucers', states: [{ id: 'none', name: 'Off' }, { id: 'on', name: 'On' }] },
		patterns: [() => geminids()],
};

const kitesFamily: Family = {
	id: 'kites',
	name: 'Kites',
	link: 'https://en.wikipedia.org/wiki/Patang',
	fact: 'Kites fill the sky across much of north India for Makar Sankranti. Unlike many Indian festivals, it follows the sun, marking its move into Capricorn, so it falls on 14 or 15 January.',
	soundtrack: KITES,
	colour: true,
	about: KITES_ABOUT,
	setting: { id: 'world', name: 'World kites', toggle: 'kites of the world', states: [{ id: 'none', name: 'Off' }, { id: 'on', name: 'On' }] },
	patterns: [() => kites()],
};

/** A month whose theme is still being made: a black window with this message. */
const teaserFamily: Family = {
	id: 'teaser',
	name: 'Coming soon',
	fact: '',
	soundtrack: KALEIDOSCOPE, // never heard: the sound button is hidden for the teaser
	patterns: [teaser],
	teaser: 'Theme under construction, come back next month to view.',
};

// The months the page offers, oldest first (month 0 is January). Only months with a finished theme, plus at most one teaser
// at the end, go here; the page holds no more than 12 at a time (one year, which can run across two calendar years).
// Each month: drop the oldest, add the new one. The Kaleidoscope is built but not released (Supreo, 3 Dec 2026).
const offered: Array<{ month: number; family: Family }> = [
	{ month: 10, family: fireworksFamily }, // November (Diwali)
	{ month: 11, family: geminidsFamily }, // December (the Geminids, which peak on 13 to 14 December)
	{ month: 0, family: kitesFamily }, // January (the kite season, Makar Sankranti)
	{ month: 1, family: teaserFamily }, // February (under construction)
];

/** The offered months (0 to 11), oldest first. */
export const OFFERED_MONTHS: number[] = offered.map((o) => o.month);

/** The month to open on: this month if it is offered, otherwise the newest finished one. */
export function startMonth(today: number): number {
	if (OFFERED_MONTHS.includes(today)) return today;
	const finished = offered.filter((o) => !o.family.teaser);
	return finished[finished.length - 1].month;
}

let last = '';

/** The month's theme, and one of its patterns chosen at random (never the one just shown). */
export function pickTheme(month: number): { family: Family; theme: Theme } {
	const family = (offered.find((o) => o.month === month) ?? offered[offered.length - 1]).family;
	let n = Math.floor(Math.random() * family.patterns.length);
	if (family.patterns.length > 1) {
		for (let tries = 0; tries < 5 && family.id + n === last; tries++) n = Math.floor(Math.random() * family.patterns.length);
	}
	last = family.id + n;
	return { family, theme: family.patterns[n]() };
}
