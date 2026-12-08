import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { CATEGORIES } from './lib/categories';

// Short dated updates: what Supreo is up to. One Markdown file each.
// The body is optional and, when present, expands in place under "Read more".
// An optional photo sits next to the update: put the image file beside the
// Markdown file (for example in an "images" folder) and point `image` at it,
// with a short `imageAlt` describing it for people who cannot see it.
const focus = z.string().regex(/^\d{1,3}% \d{1,3}%$/, 'Use two percentages, like "70% 55%".');
const now = defineCollection({
	// Files in the _drafts folder (and the images beside them) are read by the local
	// preview only. A published build does not read them at all, so neither the text
	// nor the images can end up on the site. To publish a draft, move it out of _drafts.
	loader: glob({
		pattern: process.env.NODE_ENV === 'production' ? ['**/*.md', '!_drafts/**'] : '**/*.md',
		base: './src/content/now',
		generateId: ({ entry }) => entry.replace(/^_drafts\//, '').replace(/\.md$/, ''),
	}),
	schema: ({ image }) =>
		z
			.object({
				date: z.coerce.date(),
				topic: z.string(),
				// The broad group the filter on the Home page uses (see lib/categories.ts). Left out, a post is filed under Sundries.
				category: z.enum(CATEGORIES).default('Sundries'),
				summary: z.string(),
				sample: z.boolean().default(false),
				// An optional dated update shown under the summary (same [text](https://...) links as the summary).
				update: z.object({ date: z.coerce.date(), text: z.string() }).optional(),
					// hidden: true takes the post off the published site and out of the "Last updated" date.
					// It still shows in the local preview, marked as hidden. Delete the line to bring it back.
					hidden: z.boolean().default(false),
				image: image().optional(),
				imageAlt: z.string().optional(),
				// Where the 3:2 thumbnail is anchored: "x% y%", the point of the picture that must stay in view. Default "50% 50%".
				imageFocus: focus.optional(),
				imageTitle: z.string().optional(),
				// A hand-drawn doodle that plays over the enlarged photo only (not the thumbnail). Only 'crown' so far.
				// imageDoodleAt is "left% top% width%" of the picture; default "16.5% 10% 14%".
				imageDoodle: z.enum(['crown']).optional(),
				imageDoodleAt: z.string().regex(/^d+(.d+)?% d+(.d+)?% d+(.d+)?%$/).optional(),
				// "square" shows this post's photo thumbnails as squares (for pictures that are squares themselves).
				photoShape: z.enum(['square']).optional(),
				// How large the enlarged photos open, from 0.2 to 1 (1 = fill the window as far as the picture allows). Default 1.
				photoZoom: z.number().min(0.2).max(1).optional(),
				// Several photos in one row (each opens larger). Each needs its own alt text.
				photos: z.array(z.object({ image: image(), alt: z.string(), title: z.string().optional(), focus: focus.optional() })).optional(),
				// Optional row of book covers, each linking to the publisher's page for that
				// book. Use the publisher's own image and page. alt names the book.
				covers: z
					.array(z.object({ image: image(), alt: z.string(), href: z.string().url(), heightIn: z.number(), title: z.string().optional() }))
					.optional(),
				// coversCredit: leave the line out to get the usual credit; write an empty '' to show no credit line at all.
				coversCredit: z.string().optional(),
				// An optional YouTube video. The thumbnail is a file kept on this site, so
				// nothing is requested from YouTube until someone presses play.
				video: z.object({ id: z.string(), title: z.string(), image: image() }).optional(),
			})
			.refine((d) => !d.image || d.imageAlt, {
				message: 'An update with an image needs imageAlt, a short description of the image.',
				path: ['imageAlt'],
			}),
});

// Essays under Writing. Files marked `draft: true` appear in the local preview
// only and are left out of the published site until the flag is removed.
const writing = defineCollection({
	// Anything in the _drafts folder, and the images beside it, is loaded in the
	// local preview only. In a production build it is not read at all, so
	// neither the text nor the image files can end up in the published site.
	// To publish a piece, move its file (and its images) out of _drafts.
	loader: glob({
		pattern: process.env.NODE_ENV === 'production' ? ['**/*.md', '!_drafts/**'] : '**/*.md',
		base: './src/content/writing',
		generateId: ({ entry }) => entry.replace(/^_drafts\//, '').replace(/\.md$/, ''),
	}),
	schema: z.object({
		title: z.string(),
		date: z.coerce.date(),
		// True when the date is a guess; the page then shows month and year only.
		dateApproximate: z.boolean().default(false),
		// Optional: a category label shown after the date. Leave it out for none.
		topic: z.string().optional(),
		// The date of the latest revision, for a piece first published earlier. The page then shows "First published … · Revised …",
		// and the Writing list sorts by this date (or by date when there is none), like a reissued book.
		revised: z.coerce.date().optional(),
		summary: z.string(),
		draft: z.boolean().default(false),
		// True when the piece shows images, lyrics or videos made by other people.
		// The before-publishing check lists these so each can be decided on.
		thirdPartyMedia: z.boolean().default(false),
		// The date Supreo confirmed he is happy to publish the third-party media; silences the pre-publish blocker.
		mediaConfirmed: z.coerce.date().optional(),
		// True puts this one essay on a short break: its page shows the sleeping-face panel
		// instead of the text, and the Writing list shows a grey SNOOZED pill after its title.
		maintenance: z.boolean().default(false),
		// The date the piece went live. The Writing list shows a small "NEW" pill after its title for 7 days from this date,
		// then drops it by itself (at the next build, and in the visitor's browser if the page is older).
		new: z.coerce.date().optional(),
	}),
});

// Projects listed under the Work menu and on /work/.
const work = defineCollection({
	// Pages kept in the _drafts folder show in the local preview only. A published build does not read them at all,
	// so they never appear in the Work menu, the Work list or as a page. To publish one, move its file out of _drafts.
	loader: glob({
		pattern: process.env.NODE_ENV === 'production' ? ['**/*.md', '!_drafts/**'] : '**/*.md',
		base: './src/content/work',
		generateId: ({ entry }) => entry.replace(/^_drafts\//, '').replace(/\.md$/, ''),
	}),
	schema: ({ image }) =>
		z.object({
			title: z.string(),
			// A shorter name for the Work menu in the header. The page and the Work list keep the full title.
			menuTitle: z.string().optional(),
			line: z.string(),
			meta: z.string(),
			order: z.number(),
			// The row of facts under the title. Every item is optional; only the ones given are shown.
			facts: z
				.object({
					role: z.string().optional(),
					team: z.string().optional(),
					when: z.string().optional(),
					status: z.string().optional(),
				})
				.optional(),
			// The main picture under the facts. arrowX and arrowY (percent across and down the picture)
			// put the pointer arrow's tip on the thing the page is about; leave them out for no arrow.
			hero: z
				.object({
					image: image(),
					alt: z.string(),
					caption: z.string().optional(),
					// Optional real text beside the picture (selectable, scales with zoom): a small label line, a quote and a note.
					// Use it with a picture that has no words in it.
					// Optional link under the picture, used in place of the demo link (for example "Read the deck").
					link: z.object({ url: z.string().url(), label: z.string() }).optional(),
					aside: z.object({ meta: z.string(), quote: z.string(), note: z.string().optional() }).optional(),
					arrowX: z.number().optional(),
					arrowY: z.number().optional(),
				})
				.optional(),
			// One large sentence shown under the hero.
			callout: z.string().optional(),
			// The interactive demo. It is not embedded: the page shows a link under the facts and again
			// in a "Try it" section. note is the sentence under the link in that section.
			demo: z
				.object({
					url: z.string().url(),
					title: z.string(),
					note: z.string(),
					// false leaves the "Try the interactive demo" link out from under the hero picture (the "Try it" section still has it).
					showUnderHero: z.boolean().default(true),
					// Optional: a short line above, and a list of things to open, shown in "Try it" in place of the single demo link.
					intro: z.string().optional(),
					items: z.array(z.object({ label: z.string(), url: z.string().url(), text: z.string() })).optional(),
				})
				.optional(),
		}),
});

export const collections = { now, work, writing };
