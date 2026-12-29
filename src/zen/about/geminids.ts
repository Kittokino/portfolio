// About the Geminids (December). Rewritten 2 Dec 2026 as a short story; sources checked page by page on 2 Dec 2026 (see zen-notes.md).
// What is still open:
//  - source 1 (the Bright Star Catalogue): the address given opens (through a mirror) the CDS catalogue V/50, confirmed to be Hoffleit and
//    Warren, 5th revised edition (preliminary version), 1991, 9110 stars; the canonical cdsarc.cds.unistra.fr address would not load from
//    here (a DNS error), so check it again from another network;
//  - "6,000 planets" was true in September 2025 and will be out of date: update it;
//  - Fermi's words differ between three accounts; the text says only that he is remembered for the question, in a 1950 lunchtime talk;
//  - "flying saucer" came from newspaper reports, not from the pilot's own words (he denied saying it);
//  - the credit wording is Claude's draft of Supreo's words.
import type { AboutContent } from './types';

export const GEMINIDS_ABOUT: AboutContent = {
	// Supreo's choice (26 Dec 2026). Credit and caption facts from the Space.com article; the photographer's permission has not been asked.
	banner: {
		src: `${import.meta.env.BASE_URL.replace(/\/$/, '')}/zen/about/geminids-boulder.webp`,
		alt: 'Thin streaks of meteors across a starry blue sky, above bare trees and a stone chimney.',
		width: 1140,
		height: 475,
		credit: { label: 'Photo © Cody Limber, via Space.com', url: 'https://www.space.com/23982-geminid-meteor-shower-wows-skywatchers-photos.html' },
	},
	lede: [
		'Every December the Earth crosses a trail of grit left by an asteroid. It burns up as the Geminid meteors {3}.',
		'Overhead are about 150 named stars, as seen from 35 degrees north {1}. Point at one for its name and constellation. The meteors fan out from Gemini.',
	],
	facts: [
		{ value: '13 to 14 Dec', label: 'Peak night' },
		{ value: '35 km/s', label: 'Speed of a Geminid' },
		{ value: 'Up to 120', label: 'Meteors an hour, at best' },
		{ value: '3200 Phaethon', label: 'Its parent asteroid' },
	],
	sections: [
		{
			heading: 'Why December, and why the Geminids?',
			paragraphs: [
				'The Geminids are active from 4 to 17 December and peak on the night of 13 to 14 December {3}. They are fast, at about 35 kilometres a second, and in perfect conditions about 120 an hour can be seen {3}.',
				'Their grains move on parallel paths, which seem to fan out from one point, the radiant, near the star Castor in Gemini {2}{3}{4}. Their source is unusual: 3200 Phaethon, an asteroid, though some call it a rock comet {3}{5}.',
			],
		},
		{
			heading: 'How it was built',
			paragraphs: [
				'The stars come from the Bright Star Catalogue, with their true positions, brightness and colours {1}. The meteors fly out from the real radiant {4}. Chosen for the screen: far more meteors than a real night, and a sky that turns about 120 times too fast.',
				'The sound is a translation. A meteor leaves a short-lived trail of charged air that reflects radio waves, so each bright one here becomes a ping {6}. Three real radio sources are hidden in the sky and change the hum near them: Cassiopeia A, Cygnus A and a pulsar {7}{8}{9}. Can you find them?',
			],
		},
		{
			heading: 'The fun part: why we look up for company',
			paragraphs: [
				'Part of a night sky’s pull is wondering who else is looking. Astronomers have confirmed 6,000 planets around other stars {12}, and radio telescopes scan for narrowband signals that natural sources do not easily explain {13}. In 1950, in a lunchtime conversation at Los Alamos, the physicist Enrico Fermi is remembered for asking where everybody was {11}.',
				'Large government reviews have found no evidence linking UFO reports to aliens, and almost every report is eventually explained as something ordinary, such as a meteor, a bright planet or a balloon {14}. The words “flying saucer” came from newspaper coverage of a pilot’s sighting in June 1947 {10}. So the saucers here, and Spacemoo the cow, are play.',
			],
		},
		{
			heading: 'Things to try',
			list: [
				'Drag, or use the arrow keys, to turn the sky.',
				'Scroll to zoom the view in and out.',
				'Point at a star for its name and constellation. Click a meteor to trace its path back to the radiant.',
				'Click an empty patch of sky to shoot a Geminid from the radiant, then click it to trace its path back.',
				'Turn on Saucers and click one. Pause the animation, then point at one to learn its name.',
			],
		},
	],
	further: [
		{ label: 'Stunning Geminid Meteor Shower Views Wow Skywatchers, Space.com (the photo at the top, © Cody Limber)', url: 'https://www.space.com/23982-geminid-meteor-shower-wows-skywatchers-photos.html' },
		{ label: 'Geminids, on NASA Science', url: 'https://science.nasa.gov/solar-system/meteors-meteorites/geminids/' },
		{ label: '3200 Phaethon, on Wikipedia', url: 'https://en.wikipedia.org/wiki/3200_Phaethon' },
		{ label: 'The SETI Institute, which searches for signs of other civilisations', url: 'https://www.seti.org/seti' },
	],
	sources: [
		{ label: 'Hoffleit, D. and Warren, W. H., Jr. (1991). The Bright Star Catalogue, 5th revised edition (preliminary version). NASA Astronomical Data Center; CDS catalogue V/50.', url: 'https://cdsarc.u-strasbg.fr/viz-bin/cat/V/50' },
		{ label: 'Geminids. Wikipedia, read 20 November 2026.', url: 'https://en.wikipedia.org/wiki/Geminids' },
		{ label: 'Geminids. NASA Science, page updated 13 August 2026, read 20 November 2026.', url: 'https://science.nasa.gov/solar-system/meteors-meteorites/geminids/' },
		{ label: 'Radiant (meteor shower). Wikipedia, read 20 November 2026.', url: 'https://en.wikipedia.org/wiki/Radiant_(meteor_shower)' },
		{ label: '3200 Phaethon. Wikipedia, read 20 November 2026.', url: 'https://en.wikipedia.org/wiki/3200_Phaethon' },
		{ label: 'Meteor burst communications. Wikipedia, read 20 November 2026.', url: 'https://en.wikipedia.org/wiki/Meteor_burst_communications' },
		{ label: 'PSR B0329+54. Wikipedia, read 20 November 2026.', url: 'https://en.wikipedia.org/wiki/PSR_B0329%2B54' },
		{ label: 'Cassiopeia A. Wikipedia, read 20 November 2026.', url: 'https://en.wikipedia.org/wiki/Cassiopeia_A' },
		{ label: 'Cygnus A. Wikipedia, read 20 November 2026.', url: 'https://en.wikipedia.org/wiki/Cygnus_A' },
		{ label: '1947: the year of the flying saucer. Smithsonian National Air and Space Museum, read 2 December 2026.', url: 'https://airandspace.si.edu/stories/editorial/1947-year-flying-saucer' },
		{ label: 'Fermi paradox. Wikipedia, read 2 December 2026.', url: 'https://en.wikipedia.org/wiki/Fermi_paradox' },
		{ label: 'NASA’s tally of planets outside our solar system reaches 6,000. NASA Jet Propulsion Laboratory, 17 September 2025, read 2 December 2026.', url: 'https://www.jpl.nasa.gov/news/nasas-tally-of-planets-outside-our-solar-system-reaches-6000/' },
		{ label: 'The search for extraterrestrial intelligence. SETI Institute, read 2 December 2026.', url: 'https://www.seti.org/seti' },
		{ label: 'Are UFOs or UAPs real? The Planetary Society, read 2 December 2026.', url: 'https://www.planetary.org/articles/are-ufos-or-uaps-real' },
	],
	credit: 'Designed by Supreo Mukhopadhyay, who chose the pattern and how it should behave. Built together with Claude, an AI assistant made by Anthropic, which wrote the code and helped check the facts. Any mistakes are ours.',
};
