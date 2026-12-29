// About Kites (January). Drafted 25 Dec 2026 and agreed with Supreo.
// What is still open:
//  - the Wikipedia pages were read through a helper that summarised parts of them: open each one before publishing;
//  - "much of north India", the Jaipur sketch and "charkhi" are Supreo's own knowledge (no source cited for charkhi);
//  - the Chinese swallow kite has no checked source, so it is only described by its shape;
//  - "broad" (tukkal) rests on the kite plans page; Wikipedia lists the tukkal for Pakistan and India, not Punjab;
//  - for north India, source 3 says "many parts of India".
import type { AboutContent } from './types';

export const KITES_ABOUT: AboutContent = {
	// Supreo's choice (26 Dec 2026). Credit as the article gives it; the photographer's permission has not been asked.
	banner: {
		src: `${import.meta.env.BASE_URL.replace(/\/$/, '')}/zen/about/kite-watchers.webp`,
		alt: 'Silhouettes of people watching paper kites in an orange evening sky, with buildings behind them.',
		width: 1140,
		height: 475,
		credit: { label: 'Photo © Paul Chapman, via Media India Group', url: 'https://mediaindia.eu/culture/the-culture-of-kite-flying-in-india/' },
	},
	lede: [
		'Around Makar Sankranti, in mid-January, kites fill the sky across much of north India {3}, and Gujarat holds its own festival, Uttarayan {1}. This is an evening of it, over the rooftops.',
		'The patangs and their names come from my childhood in Jaipur.',
	],
	facts: [
		{ value: '14 to 15 Jan', label: 'Gujarat’s kite festival' },
		{ value: 'Manja', label: 'Glass-coated thread' },
		{ value: '8', label: 'Countries visiting' },
		{ value: '“Kai po che!”', label: 'Or “Vo Kata!”, the call when a kite is cut' },
	],
	sections: [
		{
			heading: 'Manja and latai',
			paragraphs: [
				'A fighter kite flies on a single line, steered only by pulling and releasing it {2}. The flying thread, manja, is coated with crushed glass to cut a rival’s line {2}. When a line is cut, the winner calls “Kai po che!” in Gujarati, or “Vo Kata!” {2}. It is wound on a spool: a charkhi, or in Bengal a latai {4}.',
				'The same thread has injured and killed people, and several places restrict it {2}.',
			],
		},
		{
			heading: 'Kites of the world',
			list: [
				'Rokkaku, Japan: a six-sided fighter of bamboo and washi paper {5}.',
				'Tukkal, Pakistan and Punjab: a broad fighting kite {2}{6}.',
				'Ghuri, Bangladesh: Dhaka flies kites from its rooftops for Shakrain, in mid-January {7}.',
				'Shayan, China: a swallow-shaped kite.',
				'Wau bulan, Malaysia: the “moon kite” of Kelantan, named for its crescent {8}.',
				'Bangpae yeon, Korea: a shield kite with a hole in the middle {2}.',
				'Chula, Thailand: a five-pointed star that competes against the smaller pakpao {9}.',
				'Barrilete, Guatemala: Sumpango holds a giant kite festival every 1 November {10}.',
			],
		},
		{
			heading: 'Things to try',
			list: [
				'Move the pointer, or use the arrow keys, to make a breeze.',
				'Click a kite to make it spin. Drag it, then let go.',
				'Click a thread to snap it, or drag one kite’s thread across another’s.',
				'Click an empty patch of sky to send up a patang.',
				'Pause the animation, then point at a kite to learn its name.',
				'Click five times quickly in the sky.',
				'Press the kite button, and try the five clicks again.',
			],
		},
		{
			heading: 'Real, and chosen for the screen',
			compare: {
				real: ['The shapes of the kites', 'The coated thread', 'The festivals'],
				chosen: ['Simplified flight', 'Painted patterns and sizes', 'All these kites in one sky', 'A plane with a banner'],
			},
		},
	],
	further: [
		{ label: 'The culture of kite flying in India, Media India Group (the photo at the top, © Paul Chapman)', url: 'https://mediaindia.eu/culture/the-culture-of-kite-flying-in-india/' },
		{ label: 'Fighter kite, on Wikipedia', url: 'https://en.wikipedia.org/wiki/Fighter_kite' },
		{ label: 'Makar Sankranti, on Wikipedia', url: 'https://en.wikipedia.org/wiki/Makar_Sankranti' },
		{ label: 'Wau bulan, on Wikipedia', url: 'https://en.wikipedia.org/wiki/Wau_bulan' },
	],
	sources: [
		{ label: 'International Kite Festival in Gujarat – Uttarayan. Wikipedia, read 25 December 2026.', url: 'https://en.wikipedia.org/wiki/International_Kite_Festival_in_Gujarat_%E2%80%93_Uttarayan' },
		{ label: 'Fighter kite. Wikipedia, read 25 December 2026.', url: 'https://en.wikipedia.org/wiki/Fighter_kite' },
		{ label: 'Makar Sankranti. Wikipedia, read 25 December 2026.', url: 'https://en.wikipedia.org/wiki/Makar_Sankranti' },
		{ label: 'The Kite Runners of Kolkata. Indian Vagabond, read 25 December 2026.', url: 'https://indianvagabond.com/?p=2016' },
		{ label: 'Rokkaku dako. Wikipedia, read 25 December 2026.', url: 'https://en.wikipedia.org/wiki/Rokkaku_dako' },
		{ label: 'The elusive tukkal fighter. KitePlans.org, read 25 December 2026.', url: 'https://www.kiteplans.org/planos/tukkal/tukkal.html' },
		{ label: 'Shakrain. Wikipedia, read 25 December 2026.', url: 'https://en.wikipedia.org/wiki/Shakrain' },
		{ label: 'Wau bulan. Wikipedia, read 25 December 2026.', url: 'https://en.wikipedia.org/wiki/Wau_bulan' },
		{ label: 'Thai kites. Wikipedia, read 25 December 2026.', url: 'https://en.wikipedia.org/wiki/Thai_kites' },
		{ label: 'Sumpango, Sacatepéquez. Wikipedia, read 25 December 2026.', url: 'https://en.wikipedia.org/wiki/Sumpango,_Sacatep%C3%A9quez' },
	],
	credit: 'Designed by Supreo Mukhopadhyay, who chose the kites and how they should behave. The kites are drawn after traditional designs. Built together with Claude, an AI assistant made by Anthropic, which wrote the code and helped check the facts. Any mistakes are ours.',
};
