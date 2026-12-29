// About the Fireworks (November). DRAFT for Supreo to review (30 Nov 2026), in the three-part structure he chose; sources checked page by
// page on 2 Dec 2026 (see zen-notes.md for the table). What is still open:
//  - source 3 (Yi Peng) is a lifestyle publication: it confirms the lanterns and the 23 to 25 November 2026 dates, but a tourism authority
//    or the Chiang Mai municipality would be a better source; it does NOT support "the twelfth lunar month" (so the text no longer says it);
//  - source 2 (Time Out India) confirms Diwali on 8 November 2026 and the lamps, but not firecrackers (so the text no longer says it); the
//    page has two typo dates (Padwa and Bhai Dooj in "October");
//  - the dates are given with their year ("Diwali in 2026", "in late November in 2026"), so they stay true as history; the theme need not return every year;
//  - the credit wording is Claude's draft of Supreo's words.
import type { AboutContent } from './types';

export const FIREWORKS_ABOUT: AboutContent = {
	// Supreo's choice (26 Dec 2026). The sides are black sky added to reach the banner's shape.
	banner: {
		src: `${import.meta.env.BASE_URL.replace(/\/$/, '')}/zen/about/fireworks-bursts.webp`,
		alt: 'Three golden bursts of fireworks against a black night sky.',
		width: 1140,
		height: 475,
		credit: { label: 'Photo © Rohit Sharma, via Pexels', url: 'https://www.pexels.com/photo/vibrant-fireworks-exploding-against-starry-night-29556501/' },
	},
	lede: 'A night of fireworks, one burst at a time. No two bursts are alike, but each copies a kind that real firework makers use. Pause it and point at a burst to learn its name.',
	facts: [
		{ value: '5 Nov', label: 'Bonfire Night in Britain' },
		{ value: '8 Nov 2026', label: 'Diwali in 2026' },
		{ value: '9th century', label: 'Gunpowder in China' },
		{ value: 'Blue', label: 'Among the hardest colours to make' },
	],
	sections: [
		{
			heading: 'Why November, and why fireworks?',
			paragraphs: [
				'November is a month of lights. Diwali, the festival of lights, falls on 8 November in 2026, and homes are lit with rows of lamps {2}. On 5 November, Britain remembers the failed Gunpowder Plot of 1605 with bonfires and fireworks {1}.',
				'In northern Thailand, the festival of light Yi Peng sends paper lanterns up into the sky, in late November in 2026 {3}. The Lanterns button is a nod to it.',
			],
		},
		{
			heading: 'How it was built',
			paragraphs: [
				'Everything is drawn live in your browser, with no video and no animation library. Each burst is put together at random from a handful of traits: its kind, colours, size and how its sparks fall.',
				'The kinds use the names display makers use. A peony is a round burst of coloured stars, and a chrysanthemum adds trails of sparks {5}. A brocade throws long, lace-like tails {10}, a kamuro is dense with a large, glittery trail {6}, and a strobe blinks {10}. The colours follow the chemistry: strontium gives red, barium green, copper blue and sodium yellow {4}. Blue is among the hardest, because too much heat washes it out to white {8}.',
				'Chosen for the screen: more bursts, closer together, than a real display would fire, brighter colours and a made-up sound. There are no recordings. The launches, booms and crackle are made in the browser from tones and noise.',
			],
		},
		{
			heading: 'The fun part: why we light up the sky',
			paragraphs: [
				'Gunpowder, the heart of every firework, was found in ninth-century China by alchemists seeking a potion for immortality {7}. By the Song dynasty, fireworks were lit for festivals {9}.',
			],
		},
		{
			heading: 'Things to try',
			list: [
				'Click anywhere to set off a firework right there.',
				'Scroll to zoom in toward the pointer. It eases back on its own.',
				'Pause the animation, then point at a burst or a lantern to see its name.',
				'Turn on Lanterns and click to let one rise, as at Yi Peng {3}.',
			],
		},
	],
	further: [
		{ label: 'Vibrant fireworks exploding against starry night, Pexels (the photo at the top, © Rohit Sharma)', url: 'https://www.pexels.com/photo/vibrant-fireworks-exploding-against-starry-night-29556501/' },
		{ label: 'Fireworks, on Wikipedia', url: 'https://en.wikipedia.org/wiki/Fireworks' },
		{ label: 'The story behind Bonfire Night, from Royal Museums Greenwich', url: 'https://www.rmg.co.uk/stories/royal-history/gunpowder-plot-what-history-behind-bonfire-night' },
		{ label: 'What minerals produce the colours in fireworks, from the US Geological Survey', url: 'https://www.usgs.gov/faqs/what-minerals-produce-colors-fireworks' },
	],
	sources: [
		{ label: 'Gunpowder Plot: what is the history behind Bonfire Night? Royal Museums Greenwich, read 2 December 2026.', url: 'https://www.rmg.co.uk/stories/royal-history/gunpowder-plot-what-history-behind-bonfire-night' },
		{ label: 'Diwali 2026: when is Dhanteras, Diwali and Bhai Dooj. Time Out India, read 2 December 2026.', url: 'https://www.timeout.com/india/news/diwali-2026-when-is-dhanteras-diwali-and-bhai-dooj-110226' },
		{ label: 'Loy Krathong and Yi Peng 2026. Asia Lifestyle Magazine, 7 October 2026, read 2 December 2026.', url: 'https://www.asialifestylemagazine.com/loy-krathong-yi-peng-2026/' },
		{ label: 'What minerals produce the colors in fireworks? US Geological Survey, read 2 December 2026.', url: 'https://www.usgs.gov/faqs/what-minerals-produce-colors-fireworks' },
		{ label: 'Names of fireworks. PBS, A Capitol Fourth, read 2 December 2026.', url: 'https://www.pbs.org/a-capitol-fourth/fireworks-fun/name-that-firework/' },
		{ label: '10 dazzling fireworks effects you should know. Mental Floss, 25 June 2025, read 2 December 2026.', url: 'https://mentalfloss.com/article/31097/names-10-fireworks-effects' },
		{ label: 'The first fireworks came from a 2,000-year-old Chinese quest for immortality. Live Science, read 2 December 2026.', url: 'https://www.livescience.com/65870-fireworks-immortality-search.html' },
		{ label: 'The science of fireworks. PBS NOVA, read 2 December 2026.', url: 'https://www.pbs.org/wgbh/nova/article/fireworks-chemistry-colors' },
		{ label: 'The history of fireworks: from ancient China to the present day. History Hit, 4 November 2021, read 2 December 2026.', url: 'https://www.historyhit.com/the-history-of-fireworks-from-ancient-china-to-the-present-day/' },
		{ label: 'Fireworks effects. Phantom Fireworks, read 2 December 2026.', url: 'https://fireworks.com/safety/fireworks-effects' },
	],
	credit: 'Designed by Supreo Mukhopadhyay, who chose the shapes, the colours and how it should behave. Built together with Claude, an AI assistant made by Anthropic, which wrote the code and helped check the facts. Any mistakes are ours.',
};
