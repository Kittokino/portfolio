// The text of the "about this theme" window (opened from the theme's name). One file per theme.
//
// In the text, a link is written [words](https://address) and a citation is written {1}, which points at source number 1
// in the list of sources. Write plainly: no em dashes, short sentences. Every statement of fact must be backed by a source
// in the list, and anything not yet checked must be marked in the draft notes at the top of its file.
export interface AboutSource {
	label: string; // how it is cited: authors, title, year, publisher
	url: string;
}

export interface AboutSection {
	heading: string;
	/** Ordinary paragraphs. Keep them short; two or three to a section. */
	paragraphs?: string[];
	/** Or a short list of one-line items (used for "Things to try": what the mouse, the wheel and the keys do). */
	list?: string[];
	/** Or two short lists side by side: what is true to life, and what is chosen for the screen. */
	compare?: { real: string[]; chosen: string[] };
}

export interface AboutContent {
	/** A wide photograph across the top of the window. The file lives in public/; say what it shows in `alt`. */
	banner?: { src: string; alt: string; width: number; height: number; credit: { label: string; url: string } };
	/** The opening, under the header line (the header carries the theme's name): what it is and what you are looking at, written as a
	 *  short story. One paragraph, or an array of two or three. */
	lede: string | string[];
	/** One to four key facts shown as tiles under the opening (none is fine: no strip is drawn; an odd last tile runs the full width):
	 *  a short value and a label. Each must also be in the text, cited. */
	facts?: { value: string; label: string }[];
	sections: AboutSection[];
	/** Where to read more (not cited facts): a short list of links. */
	further: { label: string; url: string }[];
	/** The numbered sources the {n} citations point at, in order. */
	sources: AboutSource[];
	/** Who made it. */
	credit: string;
}
