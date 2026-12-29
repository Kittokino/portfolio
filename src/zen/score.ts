// The "score" of a Zen theme: when each note happens, and which note it is. The score runs on the
// animation's own clock, whether or not sound is switched on, so the picture can answer every note
// (a burst, a ring, a streak) even in silence. Sound, when it is on, plays the same notes.

/** The character of a theme's music. One soundtrack serves all of a theme's patterns. */
export interface Soundtrack {
	name: string;
	/** Frequency ratios above the root, the notes the loops may choose from. */
	scale: number[];
	/** The slow pad underneath: one entry per tone (pairs make a slightly detuned pair). */
	pad: { ratios: number[]; levels: number[] };
	/** Each loop places one note now and then. `every` is the average gap in seconds; octaves are multipliers of the root. */
	loops: { every: number; octaves: number[]; level: number }[];
	/** Seconds after the start before each loop's first note. */
	first: number[];
	/** The bell: its partials as [ratio, level] and how long it rings. */
	bell: { partials: [number, number][]; decay: number };
	/** The echo that follows each note. */
	echo: { time: number; feedback: number; tone: number; send: number };
	/** Seconds between a note being scored and being heard, for pictures that need a moment (a firework rises first). */
	leadIn?: number;
	/** A soft low thump with each note, and a faint crackle after it (fireworks). */
	thump?: boolean;
	crackle?: boolean;
	/**
	 * A "distant" soundtrack has no pad and no notes. It has a faint night-air bed, and the picture itself makes the
	 * sounds (see FxEvent): muffled booms, crackles and the woosh of a rising flare.
	 */
	distant?: boolean;
	/** With `distant`: the always-present bed is the faint hiss of a radio receiver, not the low rush of night air. */
	hiss?: boolean;
	/** With `distant`: the bed is an open-air wind, set by the picture's 'breeze' events (the kites). */
	breeze?: boolean;
}

/** A sound made by the picture itself (a distant firework): what happened, where, and how long until it is heard. */
export interface FxEvent {
	/** launch: the mild thud of a shell leaving its mortar (heard, never drawn). The others are bursts of each kind. */
	kind: 'radio' | 'tick' | 'ping' | 'ladi' | 'launch' | 'peony' | 'brocade' | 'kamuro' | 'farfalle' | 'strobe' | 'grand' | 'swish' | 'saucer' | 'scoot' | 'chime' | 'storm' | 'chirp' | 'laser' | 'clash' | 'breeze' | 'flutter' | 'drag' | 'jingle' | 'snip' | 'plane';
	pan: number; // -1 (left) to 1 (right)
	size: number; // 0 (small) to 1 (large): bigger is deeper and longer
	/** How loud this one is compared with a typical one of its kind (1 is typical): it follows the burst's real size, so a bigger burst bangs louder and a smaller one softer. */
	loud?: number;
	delay: number; // seconds until it is heard (a little behind the picture, as sound travels slower than light)
	/** Kamuro: when each visible crackle happens, in seconds after the burst, so every pop on screen is heard. */
	pops?: number[];
	/** radio (the Geminids): what the antenna hears now. hiss 0 to 1: the sky's glow in that direction; swell 0 to 1: a strong radio source in the beam. */
	radio?: { hiss: number; swell: number };
	/** saucer (the Geminids): how many seconds the warble lasts. */
	dur?: number;
	/** Farfalle: seconds after the burst when the inner layer opens, with a second, softer boom. */
	second?: number;
}

export interface NoteEvent {
	voice: number; // which loop it came from (0 to 2), or -1 if cast by the picture
	freq: number;
	level: number;
	pan: number; // -1 (left) to 1 (right)
	pitch: number; // 0 (low) to 1 (high) within the theme's range
	delay: number; // seconds until it is heard
	t: number; // animation time when it was scored
}

/** The key shifts a semitone a month, so each month sounds its own. */
export const rootFor = (month: number) => 130.81 * Math.pow(2, month / 12);

export class Score {
	private next: number[];

	constructor(
		private st: Soundtrack,
		private root: number,
	) {
		this.next = st.first.slice();
	}

	setRoot(root: number) {
		this.root = root;
	}

	/** The notes due by animation time t. */
	update(t: number): NoteEvent[] {
		const out: NoteEvent[] = [];
		this.st.loops.forEach((loop, i) => {
			if (t < this.next[i]) return;
			const octave = loop.octaves[Math.floor(Math.random() * loop.octaves.length)];
			const ratio = this.st.scale[Math.floor(Math.random() * this.st.scale.length)];
			out.push(this.make(i, this.root * octave * ratio, loop.level, Math.random() * 1.4 - 0.7, t));
			this.next[i] = t + loop.every * (0.7 + Math.random() * 0.7);
		});
		return out;
	}

	/** A note asked for by the picture (for example a firework launched by the mouse wheel). */
	cast(pan: number, pitch: number, level: number, t: number, delay?: number): NoteEvent {
		const octave = Math.pow(2, Math.round(pitch * 3));
		const ratio = this.st.scale[Math.floor(Math.random() * this.st.scale.length)];
		return this.make(-1, this.root * octave * ratio, level, pan, t, delay);
	}

	private make(voice: number, base: number, level: number, pan: number, t: number, delay?: number): NoteEvent {
		const cents = (Math.random() - 0.5) * 24; // a small, random error in pitch
		const freq = base * Math.pow(2, cents / 1200);
		const pitch = Math.min(1, Math.max(0, Math.log2(freq / this.root) / 3));
		return { voice, freq, level, pan, pitch, delay: delay ?? this.st.leadIn ?? 0, t };
	}
}
