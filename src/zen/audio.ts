// Soft, generated sound for the Zen page, in the spirit of Brian Eno's generative music. Each theme has
// its own soundtrack (see soundtracks.ts): a slow pad of sine tones that drift in pitch, and the notes
// that the score places (see score.ts). Everything is made in the browser with the Web Audio API: no
// sound files, nothing loaded from anywhere. It is created only when the visitor turns sound on.
import type { FxEvent, NoteEvent, Soundtrack } from './score';
import { KALEIDOSCOPE } from './soundtracks';

const MAX_LEVEL = 0.16;

/** The crackle sound of the fireworks: 'realistic' (the new set, 22 Nov 2026) or 'scratchy' (the set before it). */
const CRACKLE_STYLE: 'scratchy' | 'realistic' = 'realistic';
/** The 'realistic' crackles are sent to the same echo as the booms (22 Nov 2026, on trial: Supreo to listen). Set false for no echo on them. */
const CRACKLE_ECHO = true;

export class ZenAudio {
	private ctx: AudioContext | null = null;
	private master!: GainNode; // the pad, rising and falling with the breath
	private engineNote: { gain: GainNode; pan: StereoPannerNode | null } | null = null; // the plane's drone, made once
	private out!: GainNode; // everything, switched on and off with a fade
	private echo!: GainNode; // how much of each note goes into the echo
	private delay!: DelayNode;
	private feedback!: GainNode;
	private soften!: BiquadFilterNode;
	private filter!: BiquadFilterNode;
	private pan: StereoPannerNode | null = null;
	private noise: AudioBuffer | null = null;
	private pad: { oscs: OscillatorNode[]; bus: GainNode; ratios: number[] } | null = null;
	private air: { gain: GainNode; src: AudioBufferSourceNode; lfos: OscillatorNode[]; swell?: GainNode; src2?: AudioBufferSourceNode; low?: BiquadFilterNode } | null = null;
	private sound: Soundtrack = KALEIDOSCOPE;
	private root = 146.83;
	private on = false;
	private nextDrift = 0;
	private windWanted = false;
	private windNode: { gain: GainNode; src: AudioBufferSourceNode; lfos: OscillatorNode[] } | null = null;

	static supported(): boolean {
		return typeof window !== 'undefined' && !!(window.AudioContext || (window as any).webkitAudioContext);
	}

	get enabled() {
		return this.on;
	}

	/** The key for the month. */
	setRoot(root: number) {
		this.root = root;
		if (this.ctx && this.pad) this.pad.oscs.forEach((o, i) => o.frequency.setTargetAtTime(this.root * this.pad!.ratios[i], this.ctx!.currentTime, 2));
	}

	/** Change to another theme's soundtrack: the old pad fades out as the new one fades in. */
	setSoundtrack(s: Soundtrack) {
		this.sound = s;
		if (!this.ctx) return;
		this.retirePad();
		this.retireAir();
		this.buildBed();
		this.applyEcho();
	}

	/** The sound that is always there: a pad of tones, or (for a distant soundtrack) the night air. */
	private buildBed() {
		if (this.sound.distant) this.buildAir();
		else this.buildPad();
	}

	async enable() {
		if (!this.ctx) this.build();
		await this.ctx!.resume();
		const now = this.ctx!.currentTime;
		this.out.gain.cancelScheduledValues(now);
		this.out.gain.setTargetAtTime(1, now, 0.8);
		this.nextDrift = now + 2;
		this.on = true;
		this.applyWind();
	}

	/**
	 * The sound of strong wind (the fireworks' wind setting, Strong only): a low, breathy rush of filtered noise whose loudness and
	 * brightness rise and fall in slow gusts. It fades in and out over a second or two. Nothing is heard for Light or None.
	 */
	setWind(on: boolean) {
		this.windWanted = on;
		this.applyWind();
	}

	private applyWind() {
		if (!this.ctx) return;
		const c = this.ctx;
		const now = c.currentTime;
		if (this.windWanted) {
			if (!this.windNode) {
				const src = c.createBufferSource();
				src.buffer = this.noiseBuffer();
				src.loop = true;
				const high = c.createBiquadFilter();
				high.type = 'highpass';
				high.frequency.value = 140;
				const low = c.createBiquadFilter();
				low.type = 'lowpass';
				low.frequency.value = 650;
				low.Q.value = 0.6;
				const gain = c.createGain();
				gain.gain.value = 0;
				src.connect(high).connect(low).connect(gain).connect(this.out);
				// slow gusts: two slow waves move the loudness, one moves the brightness
				const lfos = [0.11, 0.17].map((hz, i) => {
					const o = c.createOscillator();
					o.frequency.value = hz;
					const d = c.createGain();
					d.gain.value = i ? 0.012 : 0.025;
					o.connect(d).connect(gain.gain);
					o.start();
					return o;
				});
				const bright = c.createOscillator();
				bright.frequency.value = 0.09;
				const bd = c.createGain();
				bd.gain.value = 240;
				bright.connect(bd).connect(low.frequency);
				bright.start();
				lfos.push(bright);
				src.start(0, Math.random() * 2);
				this.windNode = { gain, src, lfos };
			}
			this.windNode.gain.gain.setTargetAtTime(0.055, now, 1.2);
		} else if (this.windNode) {
			const node = this.windNode;
			this.windNode = null;
			node.gain.gain.setTargetAtTime(0, now, 0.8);
			setTimeout(() => {
				node.src.stop();
				node.lfos.forEach((o) => o.stop());
			}, 4500);
		}
	}

	async disable() {
		this.on = false;
		if (!this.ctx) return;
		const c = this.ctx;
		this.out.gain.cancelScheduledValues(c.currentTime);
		this.out.gain.setTargetAtTime(0, c.currentTime, 0.4);
		setTimeout(() => {
			if (!this.on) c.suspend();
		}, 1500);
	}

	private build() {
		const Ctor = window.AudioContext || (window as any).webkitAudioContext;
		const c: AudioContext = new Ctor();
		this.ctx = c;
		this.master = c.createGain();
		this.master.gain.value = MAX_LEVEL * 0.5;
		this.out = c.createGain();
		this.out.gain.value = 0;
		this.master.connect(this.out);
		this.filter = c.createBiquadFilter();
		this.filter.type = 'lowpass';
		this.filter.frequency.value = 800;
		this.filter.Q.value = 0.4;
		this.pan = c.createStereoPanner ? c.createStereoPanner() : null;
		this.filter.connect(this.master);
		if (this.pan) {
			this.out.connect(this.pan);
			this.pan.connect(c.destination);
		} else {
			this.out.connect(c.destination);
		}
		// an echo for the notes: a delay that feeds back on itself, softened each time round
		this.echo = c.createGain();
		this.delay = c.createDelay(2);
		this.feedback = c.createGain();
		this.soften = c.createBiquadFilter();
		this.soften.type = 'lowpass';
		this.echo.connect(this.delay);
		this.delay.connect(this.soften);
		this.soften.connect(this.feedback);
		this.feedback.connect(this.delay);
		this.soften.connect(this.out);
		this.applyEcho();
		this.buildBed();
	}

	/** Faint night air: very quiet, very low rushing noise that slowly swells and fades, never the same twice. */
	private buildAir() {
		const c = this.ctx!;
		const hiss = !!this.sound.hiss;
		const len = c.sampleRate * 8;
		const buf = c.createBuffer(1, len, c.sampleRate);
		const d = buf.getChannelData(0);
		let last = 0;
		for (let i = 0; i < len; i++) {
			last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; // brown noise: soft and low
			d[i] = hiss ? Math.random() * 2 - 1 : last * 3.5; // (a radio's hiss is white noise)
		}
		const src = c.createBufferSource();
		src.buffer = buf;
		src.loop = true;
		const low = c.createBiquadFilter();
		low.type = hiss ? 'bandpass' : 'lowpass';
		low.frequency.value = hiss ? 3200 : this.sound.breeze ? 380 : 320;
		if (hiss) low.Q.value = 0.35;
		const gain = c.createGain();
		gain.gain.value = 0;
		src.connect(low).connect(gain).connect(this.out);
		// two very slow swells of different lengths, so the air never repeats exactly
		const lfos = [0.043, 0.071].map((hz, i) => {
			const o = c.createOscillator();
			o.frequency.value = hz;
			const depth = c.createGain();
			depth.gain.value = hiss ? (i ? 0.0015 : 0.0025) : this.sound.breeze ? (i ? 0.0015 : 0.0025) : i ? 0.006 : 0.01;
			o.connect(depth).connect(gain.gain);
			o.start();
			return o;
		});
		src.start();
		gain.gain.setTargetAtTime(hiss ? 0.011 : this.sound.breeze ? 0.012 : 0.03, c.currentTime, 2);
		// the radio's second layer: a lower, rounder rush that swells when the antenna points at a strong radio source
		let swell: GainNode | undefined;
		let src2: AudioBufferSourceNode | undefined;
		if (hiss) {
			src2 = c.createBufferSource();
			src2.buffer = buf;
			src2.loop = true;
			const band = c.createBiquadFilter();
			band.type = 'bandpass';
			band.frequency.value = 650;
			band.Q.value = 0.6;
			swell = c.createGain();
			swell.gain.value = 0;
			src2.connect(band).connect(swell).connect(this.out);
			src2.start(0, 3.1);
		}
		this.air = { gain, src, lfos, swell, src2, low };
	}

	/** What the antenna hears now (the Geminids): the sky's glow in that direction sets the hiss, a strong source swells it. */
	private radio(hiss: number, swell: number) {
		if (!this.ctx || !this.air) return;
		const now = this.ctx.currentTime;
		this.air.gain.gain.setTargetAtTime(0.006 + 0.014 * hiss, now, 0.3);
		this.air.swell?.gain.setTargetAtTime(0.024 * swell, now, 0.35);
	}

	/** One tick of a pulsar: a very short, dry click. */
	private tick(size: number, when: number) {
		const c = this.ctx!;
		const src = c.createBufferSource();
		src.buffer = this.noiseBuffer();
		const band = c.createBiquadFilter();
		band.type = 'bandpass';
		band.frequency.value = 1900;
		band.Q.value = 1.1;
		const g = c.createGain();
		g.gain.setValueAtTime(0, when);
		g.gain.linearRampToValueAtTime(0.05 + 0.1 * size, when + 0.002);
		g.gain.exponentialRampToValueAtTime(0.0001, when + 0.035);
		src.connect(band).connect(g).connect(this.out);
		src.start(when, Math.random() * 2);
		src.stop(when + 0.06);
	}

	private retireAir() {
		if (!this.ctx || !this.air) return;
		const { gain, src, lfos, swell, src2 } = this.air;
		gain.gain.cancelScheduledValues(this.ctx.currentTime);
		gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.6);
		swell?.gain.setTargetAtTime(0, this.ctx.currentTime, 0.6);
		setTimeout(() => {
			src.stop();
			src2?.stop();
			lfos.forEach((o) => o.stop());
		}, 3000);
		this.air = null;
	}

	private applyEcho() {
		const e = this.sound.echo;
		this.echo.gain.value = e.send;
		this.delay.delayTime.value = e.time;
		this.feedback.gain.value = e.feedback;
		this.soften.frequency.value = e.tone;
	}

	private buildPad() {
		const c = this.ctx!;
		const { ratios, levels } = this.sound.pad;
		const bus = c.createGain();
		bus.gain.value = 0;
		bus.connect(this.filter);
		const oscs = ratios.map((r, i) => {
			const o = c.createOscillator();
			o.type = 'sine';
			o.frequency.value = this.root * r;
			o.detune.value = i % 2 ? 4 : -4;
			const g = c.createGain();
			g.gain.value = levels[i];
			o.connect(g).connect(bus);
			o.start();
			return o;
		});
		bus.gain.setTargetAtTime(1, c.currentTime, 1.2);
		this.pad = { oscs, bus, ratios };
	}

	private retirePad() {
		if (!this.ctx || !this.pad) return;
		const { oscs, bus } = this.pad;
		bus.gain.setTargetAtTime(0, this.ctx.currentTime, 0.7);
		setTimeout(() => oscs.forEach((o) => o.stop()), 4000);
		this.pad = null;
	}

	/** Called every frame: the pad rises and falls with the breath and drifts in pitch, and follows the pointer a little. */
	update(breath: number, nx: number, ny: number) {
		if (!this.ctx || !this.on || !this.pad) return;
		const now = this.ctx.currentTime;
		this.master.gain.setTargetAtTime(MAX_LEVEL * (0.35 + 0.65 * breath), now, 0.3);
		this.filter.frequency.setTargetAtTime(380 + 1100 * (1 - ny) + 300 * breath, now, 0.4);
		this.pan?.pan.setTargetAtTime((nx - 0.5) * 0.9, now, 0.5);
		// texture: every few seconds each pad tone wanders to a new, slightly different pitch
		if (now >= this.nextDrift) {
			this.pad.oscs.forEach((o, i) => o.detune.setTargetAtTime((i % 2 ? 4 : -4) + (Math.random() - 0.5) * 22, now, 3.5));
			this.nextDrift = now + 4 + Math.random() * 4;
		}
	}

	/** Play a note from the score (only while sound is on). */
	play(ev: NoteEvent) {
		if (!this.ctx || !this.on) return;
		const when = this.ctx.currentTime + ev.delay;
		this.bell(ev.freq, ev.level, ev.pan, when);
		if (this.sound.thump) this.thump(ev.freq, ev.level, when);
		if (this.sound.crackle) this.crackle(ev.level, when);
	}

	/** A sound made by the picture (a firework). It is heard after ev.delay seconds: a touch behind the light, as sound is. */
	fx(ev: FxEvent) {
		if (!this.ctx || !this.on) return;
		const when = this.ctx.currentTime + ev.delay;
		if (ev.kind === 'launch') {
			this.thud(when, ev.pan);
			return;
		}
		if (ev.kind === 'breeze') {
			if (this.sound.breeze && this.air) {
				this.air.gain.gain.setTargetAtTime(0.008 + 0.018 * ev.size, this.ctx.currentTime, 0.6);
				this.air.low?.frequency.setTargetAtTime(300 + 220 * ev.size, this.ctx.currentTime, 0.6);
				this.pan?.pan.setTargetAtTime(ev.pan * 0.5, this.ctx.currentTime, 0.8);
			}
			return;
		}
		if (ev.kind === 'jingle') {
			this.jingle(when, ev.pan, ev.size);
			return;
		}
		if (ev.kind === 'plane') {
			this.drone(ev.pan, ev.loud ?? 1);
			return;
		}
		if (ev.kind === 'drag') {
			this.heldFlutter(ev.pan, ev.size, ev.loud ?? 1);
			return;
		}
		if (ev.kind === 'flutter') {
			this.flutter(when, ev.pan, ev.size, ev.loud ?? 1);
			return;
		}
		if (ev.kind === 'snip') {
			this.snip(when, ev.pan);
			return;
		}
		if (ev.kind === 'radio') {
			if (ev.radio) this.radio(ev.radio.hiss, ev.radio.swell);
			return;
		}
		if (ev.kind === 'tick') {
			this.tick(ev.size, when);
			return;
		}
		if (ev.kind === 'ping') {
			this.ping(when, ev.pan, ev.size);
			return;
		}
			if (ev.kind === 'ladi') {
				this.ladi(when, ev.pan, ev.size);
				return;
			}
			if (ev.kind === 'chime') {
this.chime(when, ev.pan, ev.size, ev.loud ?? 1);
				return;
			}
			if (ev.kind === 'chirp') {
					this.chirp(when, ev.pan, Math.round(ev.size));
					return;
				}
				if (ev.kind === 'laser') {
					this.laser(when, ev.pan);
					return;
				}
				if (ev.kind === 'clash') {
					this.clash(when, ev.pan);
					return;
				}
				if (ev.kind === 'storm') {
				this.storm(when);
				return;
			}
			if (ev.kind === 'saucer') {
				this.saucerHum(when, ev.pan, ev.size, ev.dur ?? 4);
				return;
			}
			if (ev.kind === 'scoot') {
				this.scoot(when, ev.pan, ev.size);
				return;
			}
			if (ev.kind === 'swish') {
				this.swish(when, ev.pan, ev.size);
				return;
			}
		// no kind may bang louder than a typical Chrysanthemum (the grand one stays the loudest)
		const loud = ev.kind === "grand" ? (ev.loud ?? 1) : Math.min(ev.loud ?? 1, 0.34 / (0.22 + 0.14 * ev.size));
		this.boom(ev.size, when, ev.pan, loud);
if (ev.kind === 'grand') {
			this.rumble(when + 0.1);
this.crackle(0.07 * loud, when + 1.0, 18, 0.12); // glitter falling
		} else if (ev.kind === 'kamuro') {
if (ev.pops) this.pops(when, ev.pops, ev.pan, 0.85 * loud); // every crackle that is seen is heard (15 % quieter since 22 Nov 2026)
this.crackle(0.0425 * loud, when + 1.2, 14, 0.16);
		} else if (ev.kind === 'strobe') {
			if (ev.pops) this.ticks(when, ev.pops, ev.pan); // a rain of tiny ticks as the stars come and go
		} else if (ev.kind === 'farfalle') {
			this.boom(ev.size * 0.7, when + (ev.second ?? 0.6), ev.pan, 0.55); // the inner layer opening
			this.crackle(0.05, when + (ev.second ?? 0.6) + 0.2, 10, 0.1);
		} else if (ev.kind === 'brocade') {
this.crackle(0.06 * loud, when + 0.5, 22, 0.12); // glittering tails
		}
	}

	/** A deep, rounded boom, slightly distant: a low tone that drops, soft low noise, a long dark echo. */
	private boom(size: number, when: number, pan: number, gain: number) {
		const c = this.ctx!;
		const decay = 0.8 + size * 1.1;
		const level = (0.22 + 0.14 * size) * gain;
		const g = c.createGain();
		g.gain.setValueAtTime(0, when);
		g.gain.linearRampToValueAtTime(level, when + 0.012); // a quick attack, so it is clear and close
		g.gain.exponentialRampToValueAtTime(0.0001, when + decay);
		const low = c.createBiquadFilter();
		low.type = 'lowpass';
		low.frequency.value = 1100 - 350 * size; // bigger is deeper, but all of it is open and clear
		const src = c.createBufferSource();
		src.buffer = this.noiseBuffer();
		const ng = c.createGain();
		ng.gain.value = 1.5; // more body of noise, less of the pure tone (which sounded hollow)
		src.connect(low).connect(ng).connect(g);
		// a short crack at the start gives the boom its edge
		const crackSrc = c.createBufferSource();
		crackSrc.buffer = this.noiseBuffer();
		const crackBand = c.createBiquadFilter();
		crackBand.type = 'bandpass';
		crackBand.frequency.value = 1600;
		crackBand.Q.value = 0.7;
		const cg = c.createGain();
		cg.gain.setValueAtTime(0, when);
		cg.gain.linearRampToValueAtTime(0.5, when + 0.004);
		cg.gain.exponentialRampToValueAtTime(0.0001, when + 0.09);
		crackSrc.connect(crackBand).connect(cg).connect(g);
		crackSrc.start(when, Math.random() * 2);
		crackSrc.stop(when + 0.12);
		// the rounded body: a sine that falls from about twice its pitch (high enough for laptop speakers to play)
		const o = c.createOscillator();
		o.type = 'sine';
		const f = 105 - 30 * size;
		o.frequency.setValueAtTime(f * 2, when);
		o.frequency.exponentialRampToValueAtTime(f, when + 0.22);
		const og = c.createGain();
		og.gain.value = 0.9;
		o.connect(og).connect(g);
		this.route(g, pan, true);
		src.start(when, Math.random() * 1.5);
		src.stop(when + decay + 0.1);
		o.start(when);
		o.stop(when + decay + 0.1);
	}

	/**
	 * A "ladi": a string of small firecrackers lit by someone nearby. A fast, crisp, uneven run of sharp cracks (no echo),
	 * a few of them with a little thump, ending with a louder bang. Sound only; nothing is drawn for it.
	 */
	private ladi(when: number, pan: number, size: number) {
		const c = this.ctx!;
		const count = Math.round(16 + size * 26);
		const src = c.createBufferSource();
		src.buffer = this.noiseBuffer();
		const band = c.createBiquadFilter();
		band.type = 'highpass'; // everything above about 1.8 kHz: sharp and bright, as from the next plot
		band.frequency.value = 1800;
		band.Q.value = 0.7;
		const g = c.createGain();
		g.gain.value = 0;
		let t = when;
		for (let i = 0; i < count; i++) {
			const last = i === count - 1;
			const level = last ? 1 : 0.5 + Math.random() * 0.4; // louder than before: it is meant to be close, and it was not noticed
			g.gain.setValueAtTime(level, t);
			g.gain.exponentialRampToValueAtTime(0.0001, t + (last ? 0.2 : 0.018 + Math.random() * 0.02)); // short, so each is a sharp crack
			if (last || Math.random() < 0.3) this.crackThump(t, pan, last ? 0.35 : 0.2);
			// the run is uneven and speeds up a little, as a string of crackers does
			t += (0.04 + Math.random() * 0.1) * (1 - 0.5 * (i / count));
		}
		src.connect(band).connect(g);
		this.route(g, pan, false);
		src.start(when, Math.random() * 2);
		src.stop(t + 0.3);
	}

	/** A small low thump under one cracker. */
	private crackThump(when: number, pan: number, level: number) {
		const c = this.ctx!;
		const g = c.createGain();
		g.gain.setValueAtTime(0, when);
		g.gain.linearRampToValueAtTime(level, when + 0.004);
		g.gain.exponentialRampToValueAtTime(0.0001, when + 0.12);
		const o = c.createOscillator();
		o.type = 'sine';
		o.frequency.setValueAtTime(190, when);
		o.frequency.exponentialRampToValueAtTime(80, when + 0.1);
		o.connect(g);
		this.route(g, pan, false);
		o.start(when);
		o.stop(when + 0.15);
	}

	/**
	 * A radio meteor echo: a short ping from a distant transmitter bouncing off a meteor's ionised trail, with the quick
	 * fall in pitch (the Doppler shift as the trail drifts). A brighter meteor rings longer and louder.
	 */
	private ping(when: number, pan: number, size: number) {
		const c = this.ctx!;
		const dur = 0.14 + 0.85 * size;
		const f0 = 880 + Math.random() * 520;
		const g = c.createGain();
		g.gain.setValueAtTime(0, when);
		g.gain.linearRampToValueAtTime(0.04 + 0.09 * size, when + 0.006);
		g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
		const o = c.createOscillator();
		o.type = 'sine';
		o.frequency.setValueAtTime(f0 * 1.06, when);
		o.frequency.exponentialRampToValueAtTime(f0, when + Math.min(0.25, dur)); // the Doppler drop
		const h2 = c.createOscillator(); // a faint second tone, so it sounds like a receiver and not a test tone
		h2.type = 'sine';
		h2.frequency.setValueAtTime(f0 * 2.01 * 1.06, when);
		h2.frequency.exponentialRampToValueAtTime(f0 * 2.01, when + Math.min(0.25, dur));
		const hg = c.createGain();
		hg.gain.value = 0.12;
		o.connect(g);
		h2.connect(hg).connect(g);
		this.route(g, pan, true);
		o.start(when);
		h2.start(when);
		o.stop(when + dur + 0.05);
		h2.stop(when + dur + 0.05);
	}

	/** A paper lantern let go (24 Nov 2026): one soft, round bell note with a little shimmer, quiet and long. */
private chime(when: number, pan: number, size: number, loud = 1) {
		const c = this.ctx!;
		const notes = [523.25, 587.33, 659.25, 783.99, 880]; // a pentatonic set, so any two sound well together
		const f0 = notes[Math.floor(size * 4.99)];
		const dur = 2.2;
		const g = c.createGain();
		g.gain.setValueAtTime(0, when);
g.gain.linearRampToValueAtTime(0.05 * loud, when + 0.01);
		g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
		for (const [ratio, level] of [[1, 1], [2.76, 0.22], [5.4, 0.06]] as [number, number][]) {
			const o = c.createOscillator();
			o.type = 'sine';
			o.frequency.value = f0 * ratio;
			const og = c.createGain();
			og.gain.value = level;
			o.connect(og).connect(g);
			o.start(when);
			o.stop(when + dur + 0.05);
		}
		this.route(g, pan, true);
	}

	/** One soft synthesized note: a glide from f0 to f1, with an optional wobble. */
	private blip(when: number, pan: number, type: OscillatorType, f0: number, f1: number, dur: number, peak: number, wobHz = 0, wobDepth = 0) {
		const c = this.ctx!;
		const o = c.createOscillator();
		o.type = type;
		o.frequency.setValueAtTime(f0, when);
		o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), when + dur);
		const g = c.createGain();
		g.gain.setValueAtTime(0, when);
		g.gain.linearRampToValueAtTime(peak, when + Math.min(0.03, dur * 0.3));
		g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
		const low = c.createBiquadFilter();
		low.type = 'lowpass';
		low.frequency.value = 3500;
		o.connect(low).connect(g);
		const nodes: OscillatorNode[] = [o];
		if (wobHz > 0) {
			const l = c.createOscillator();
			l.frequency.value = wobHz;
			const lg = c.createGain();
			lg.gain.value = wobDepth;
			l.connect(lg).connect(o.frequency);
			nodes.push(l);
		}
		this.route(g, pan, true);
		for (const n of nodes) {
			n.start(when);
			n.stop(when + dur + 0.05);
		}
	}

	/**
	 * The aliens talking (27 Nov 2026): one short phrase of a chirp or warble in the voice of a design (size = the design: 0 Silver
	 * Classic, a quick two-note chirp; 1 Teal Lander, a bubbly wobble; 2 Violet Bubble, high glassy pips; 3 Graphite Mothership, a slow
	 * low murmur; 4 the Cow, a low glide). The notes come from one gentle scale, so they never clash. Quiet.
	 */
	private chirp(when: number, pan: number, voice: number) {
		const sc = [1, 1.125, 1.25, 1.5, 1.667];
		const pick = () => sc[Math.floor(Math.random() * sc.length)];
		if (voice === 0) {
			const f = 700 * pick();
			this.blip(when, pan, 'triangle', f, f * 1.45, 0.11, 0.04);
			this.blip(when + 0.13, pan, 'triangle', f * 1.45, f * 1.1, 0.16, 0.04);
		} else if (voice === 1) {
			const f = 520 * pick();
			this.blip(when, pan, 'sine', f, f * 1.2, 0.42, 0.05, 13, f * 0.05);
		} else if (voice === 2) {
			const f = 1500 * pick();
			this.blip(when, pan, 'sine', f, f * 1.05, 0.09, 0.03);
			this.blip(when + 0.12, pan, 'sine', f * 1.25, f * 1.3, 0.12, 0.03);
		} else if (voice === 3) {
			const f = 120 * pick();
			this.blip(when, pan, 'sine', f, f * 0.8, 0.9, 0.07, 4, f * 0.03);
			this.blip(when, pan, 'triangle', f * 2, f * 1.6, 0.9, 0.02);
		} else if (voice === 5) {
			// Dashing Dolly: a bright, rising little giggle of three notes
			const f = 880 * pick();
			this.blip(when, pan, 'sine', f, f * 1.12, 0.1, 0.035);
			this.blip(when + 0.11, pan, 'sine', f * 1.25, f * 1.3, 0.1, 0.035);
			this.blip(when + 0.22, pan, 'triangle', f * 1.5, f * 1.7, 0.16, 0.03, 16, f * 0.02);
		} else {
			this.blip(when, pan, 'sawtooth', 220, 95, 0.95, 0.03, 6, 6);
		}
	}

	/** A laser bolt leaving a saucer: a bright "pew", a quick fall in pitch. */
	private laser(when: number, pan: number) {
		this.blip(when, pan, 'sawtooth', 2600, 320, 0.26, 0.03);
		this.blip(when, pan, 'sine', 1300, 160, 0.26, 0.03);
	}

	/** A bolt hits: a crunchy clang and a thump, then a few jumbled, cross chirps (a ruckus). */
	private clash(when: number, pan: number) {
		const c = this.ctx!;
		const src = c.createBufferSource();
		src.buffer = this.noiseBuffer();
		const bp = c.createBiquadFilter();
		bp.type = 'bandpass';
		bp.frequency.value = 1500;
		bp.Q.value = 1.2;
		const g = c.createGain();
		g.gain.setValueAtTime(0.09, when);
		g.gain.exponentialRampToValueAtTime(0.0001, when + 0.45);
		src.connect(bp).connect(g);
		this.route(g, pan, true);
		src.start(when);
		src.stop(when + 0.5);
		this.blip(when, pan, 'sine', 140, 45, 0.35, 0.09);
		this.blip(when, pan, 'square', 900, 400, 0.18, 0.025);
		for (let i = 0; i < 4; i++) {
			const t = when + 0.18 + i * 0.12 + Math.random() * 0.05;
			const f = 500 + Math.random() * 1700;
			this.blip(t, pan, Math.random() < 0.5 ? 'triangle' : 'sine', f, f * (0.6 + Math.random() * 1), 0.12 + Math.random() * 0.1, 0.035, Math.random() < 0.5 ? 18 : 0, f * 0.05);
		}
	}

	/** The meteor storm (27 Nov 2026): a swell of filtered noise that rises and falls over about 3.6 s, like a rush of air, quiet. */
	private storm(when: number) {
		const c = this.ctx!;
		const dur = 3.6;
		const src = c.createBufferSource();
		src.buffer = this.noiseBuffer();
		src.loop = true;
		const bp = c.createBiquadFilter();
		bp.type = 'bandpass';
		bp.Q.value = 0.8;
		bp.frequency.setValueAtTime(500, when);
		bp.frequency.exponentialRampToValueAtTime(3200, when + dur * 0.6);
		bp.frequency.exponentialRampToValueAtTime(900, when + dur);
		const g = c.createGain();
		g.gain.setValueAtTime(0, when);
		g.gain.linearRampToValueAtTime(0.06, when + dur * 0.45);
		g.gain.linearRampToValueAtTime(0, when + dur);
		src.connect(bp).connect(g);
		this.route(g, 0, false);
		src.start(when);
		src.stop(when + dur + 0.1);
	}

	/**
	 * A little flying saucer passing (24 Nov 2026): a soft, wobbling two-tone warble that swells and fades, like a toy theremin.
	 * A bigger (nearer) saucer is louder and a little lower. Quiet: it is a background touch.
	 */
	private saucerHum(when: number, pan: number, size: number, dur: number) {
		const c = this.ctx!;
		const base = 520 - 120 * size + Math.random() * 60;
		const g = c.createGain();
		const peak = 0.018 + 0.03 * size;
		g.gain.setValueAtTime(0, when);
		g.gain.linearRampToValueAtTime(peak, when + dur * 0.35);
		g.gain.setValueAtTime(peak, when + dur * 0.6);
		g.gain.linearRampToValueAtTime(0, when + dur);
		const o = c.createOscillator();
		o.type = 'triangle';
		o.frequency.setValueAtTime(base, when);
		o.frequency.linearRampToValueAtTime(base * 1.12, when + dur * 0.5);
		o.frequency.linearRampToValueAtTime(base * 0.94, when + dur);
		const o2 = c.createOscillator(); // a fifth above, a little out of tune, for the hollow, otherworldly sound
		o2.type = 'sine';
		o2.frequency.setValueAtTime(base * 1.505, when);
		o2.frequency.linearRampToValueAtTime(base * 1.6, when + dur * 0.5);
		o2.frequency.linearRampToValueAtTime(base * 1.4, when + dur);
		const g2 = c.createGain();
		g2.gain.value = 0.55;
		const lfo = c.createOscillator(); // the wobble
		lfo.type = 'sine';
		lfo.frequency.value = 5 + Math.random() * 2;
		const lg = c.createGain();
		lg.gain.value = base * 0.035;
		lfo.connect(lg);
		lg.connect(o.frequency);
		lg.connect(o2.frequency);
		const low = c.createBiquadFilter();
		low.type = 'lowpass';
		low.frequency.value = 2400;
		o.connect(low);
		o2.connect(g2).connect(low);
		low.connect(g);
		this.route(g, pan, true);
		for (const n of [o, o2, lfo]) {
			n.start(when);
			n.stop(when + dur + 0.05);
		}
	}

	/** The saucer decides to scoot: a quick dip in pitch, then a bright rising whoop (an elastic "boing-zip"). */
	private scoot(when: number, pan: number, size: number) {
		const c = this.ctx!;
		const g = c.createGain();
		const peak = 0.05 + 0.05 * size;
		g.gain.setValueAtTime(0, when);
		g.gain.linearRampToValueAtTime(peak, when + 0.03);
		g.gain.setValueAtTime(peak, when + 0.16);
		g.gain.exponentialRampToValueAtTime(0.0001, when + 0.55);
		const o = c.createOscillator();
		o.type = 'sine';
		o.frequency.setValueAtTime(520, when);
		o.frequency.exponentialRampToValueAtTime(300, when + 0.15);
		o.frequency.exponentialRampToValueAtTime(2600, when + 0.45);
		const o2 = c.createOscillator();
		o2.type = 'triangle';
		o2.frequency.setValueAtTime(1040, when);
		o2.frequency.exponentialRampToValueAtTime(600, when + 0.15);
		o2.frequency.exponentialRampToValueAtTime(5200, when + 0.45);
		const g2 = c.createGain();
		g2.gain.value = 0.25;
		o.connect(g);
		o2.connect(g2).connect(g);
		this.route(g, pan, true);
		o.start(when);
		o2.start(when);
		o.stop(when + 0.6);
		o2.stop(when + 0.6);
	}

	/** The mild thud of a shell leaving its mortar. */
	private thud(when: number, pan: number) {
		const c = this.ctx!;
		const g = c.createGain();
		g.gain.setValueAtTime(0, when);
		g.gain.linearRampToValueAtTime(0.1, when + 0.015);
		g.gain.exponentialRampToValueAtTime(0.0001, when + 0.45);
		const o = c.createOscillator();
		o.type = 'sine';
		o.frequency.setValueAtTime(150, when);
		o.frequency.exponentialRampToValueAtTime(70, when + 0.2);
		const low = c.createBiquadFilter();
		low.type = 'lowpass';
		low.frequency.value = 800;
		o.connect(low).connect(g);
		this.route(g, pan, false);
		o.start(when);
		o.stop(when + 0.5);
	}

	/**
	 * Which crackle sound the fireworks use. "scratchy" is the state of 22 Nov 2026 before the new set (the bandpassed white-noise
	 * pops); "realistic" is the new set: a mix of sharp short clicks and very faint ones, the whole group fading as the explosion
	 * dies out. Supreo can compare them by adding ?crackle=scratchy to the address; to go back for good, set CRACKLE_STYLE to 'scratchy'.
	 */
	private crackleStyle(): 'scratchy' | 'realistic' {
		if (!this.sound.distant) return 'scratchy'; // only the fireworks and the radio use the new set
		let q: string | null = null;
		try {
			q = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('crackle') : null;
		} catch {
			q = null;
		}
		if (q === 'scratchy' || q === 'realistic') return q;
		return CRACKLE_STYLE;
	}

	/**
	 * One click of a crackle ("Realistic"): a very short slice of noise with the low end taken off and the top softened (no
	 * pitch and no ringing filter, which is what made the soft pops sound like a chamber), a sudden start and a very quick decay.
	 */
	private click(when: number, level: number, out: AudioNode, len = 0.008 + Math.random() * 0.014) {
		const c = this.ctx!;
		const src = c.createBufferSource();
		src.buffer = this.noiseBuffer();
		const high = c.createBiquadFilter();
		high.type = 'highpass';
		high.frequency.value = 1800 + Math.random() * 1500;
		high.Q.value = 0.7;
		const low = c.createBiquadFilter();
		low.type = 'lowpass';
		low.frequency.value = 8500;
		low.Q.value = 0.5;
		const g = c.createGain();
		g.gain.setValueAtTime(0, when);
		g.gain.linearRampToValueAtTime(level, when + 0.0006);
		g.gain.exponentialRampToValueAtTime(0.0001, when + len);
		src.connect(high).connect(low).connect(g).connect(out);
		src.start(when, Math.random() * 3);
		src.stop(when + len + 0.02);
	}

	/** Each crackle that the picture shows (the Kamuro's pops), at its own moment. */
	private pops(when: number, offsets: number[], pan: number, gain = 1) {
		if (this.crackleStyle() === 'scratchy') {
			this.popsScratchy(when, offsets, pan, gain);
			return;
		}
		// "Realistic": each pop is one to three clicks very close together, some sharp and some very faint, and the whole group
		// grows quieter toward the end of the burst
		const c = this.ctx!;
		const bus = c.createGain();
		bus.gain.value = 1;
		this.route(bus, pan, CRACKLE_ECHO);
		const sorted = [...offsets].sort((a, b) => a - b);
		const span = Math.max(0.5, sorted[sorted.length - 1] - sorted[0]);
		for (const off of sorted) {
			const fade = Math.pow(1 - 0.85 * ((off - sorted[0]) / span), 1.3);
			const n = 1 + Math.floor(Math.random() * 3);
			for (let i = 0; i < n; i++) {
				const sharp = Math.random() < 0.4;
				const level = (sharp ? 0.13 + Math.random() * 0.06 : 0.02 + Math.random() * 0.02) * fade * gain;
				this.click(when + off + i * (0.012 + Math.random() * 0.03), level, bus);
			}
		}
	}

	/** Each crackle that the picture shows (the Kamuro's pops), at its own moment: the "Scratchy" set. */
	private popsScratchy(when: number, offsets: number[], pan: number, gain = 1) {
		const c = this.ctx!;
		const src = c.createBufferSource();
		src.buffer = this.noiseBuffer();
		const band = c.createBiquadFilter();
		band.type = 'bandpass';
		band.frequency.value = 3200;
		band.Q.value = 0.8;
		const g = c.createGain();
		g.gain.value = 0;
		let end = when;
		for (const off of offsets) {
			const t = when + off;
			// a pop is a few tiny clicks close together
			for (let i = 0; i < 3; i++) {
				const tt = t + i * 0.035 + Math.random() * 0.02;
				g.gain.setValueAtTime(0.2 * gain * (1 - i * 0.25), tt);
				g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.03);
				end = Math.max(end, tt + 0.04);
			}
		}
		src.connect(band).connect(g);
		this.route(g, pan, false);
		src.start(when);
		src.stop(end + 0.2);
	}

	/**
	 * The swish of a rocket rising to the sky: a shrill, thin rush of air whose pitch sinks as it climbs away (changed 22 Nov 2026: it first rose), quiet at first, swelling,
	 * then thinning out as it gets far away. Sound only, between the bursts; nothing is drawn for it.
	 * (22 Nov 2026: made much shriller after Supreo found the first one too low and soft.)
	 */
	private swish(when: number, pan: number, size: number) {
		const c = this.ctx!;
		const dur = 0.9 + 0.7 * size;
		const src = c.createBufferSource();
		src.buffer = this.noiseBuffer();
		const band = c.createBiquadFilter();
		band.type = 'bandpass';
		band.Q.value = 6;
		band.frequency.setValueAtTime(7500 + 1200 * size, when); // it starts high and sinks as the rocket climbs away (Doppler, and the air takes the top off distant sound)
		band.frequency.exponentialRampToValueAtTime(3000 + 500 * size, when + dur);
		const high = c.createBiquadFilter();
		high.type = 'highpass'; // nothing low at all: thin and piercing, not a whoosh
		high.frequency.value = 1200;
		const g = c.createGain();
		g.gain.setValueAtTime(0.0001, when);
		g.gain.linearRampToValueAtTime(0.085, when + dur * 0.6);
		g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
		src.connect(band).connect(high).connect(g);
		this.route(g, pan, false);
		src.start(when, Math.random() * 2.5);
		src.stop(when + dur + 0.1);
		// a shrill whistle of air riding on top, sinking as the rocket climbs away
		const o = c.createOscillator();
		o.type = 'sine';
		o.frequency.setValueAtTime(6800 + 800 * size, when);
		o.frequency.exponentialRampToValueAtTime(3600 + 400 * size, when + dur);
		const og = c.createGain();
		og.gain.setValueAtTime(0.0001, when);
		og.gain.linearRampToValueAtTime(0.03, when + dur * 0.55);
		og.gain.exponentialRampToValueAtTime(0.0001, when + dur);
		o.connect(og);
		this.route(og, pan, false);
		o.start(when);
		o.stop(when + dur + 0.1);
	}

	/** A rain of tiny, dry ticks (the Strobe's twinkling stars), each at its own moment, a little different in loudness. */
	private ticks(when: number, offsets: number[], pan: number) {
		const c = this.ctx!;
		const src = c.createBufferSource();
		src.buffer = this.noiseBuffer();
		const band = c.createBiquadFilter();
		band.type = 'bandpass';
		band.frequency.value = 4800;
		band.Q.value = 1.2;
		const g = c.createGain();
		g.gain.value = 0;
		let end = when;
		for (const off of [...offsets].sort((a, b) => a - b)) {
			const t = when + off;
			g.gain.setValueAtTime((0.025 + Math.random() * 0.05) * 0.75, t); // 25 % quieter (22 Nov 2026)
			g.gain.exponentialRampToValueAtTime(0.0001, t + 0.014);
			end = Math.max(end, t + 0.02);
		}
		src.connect(band).connect(g);
		this.route(g, pan, false);
		src.start(when);
		src.stop(end + 0.2);
	}

	/** Connect a sound to the output (panned), and, if wanted, to the echo. */
	private route(g: GainNode, pan: number, echo: boolean) {
		const c = this.ctx!;
		const p = c.createStereoPanner ? c.createStereoPanner() : null;
		if (p) {
			p.pan.value = Math.max(-1, Math.min(1, pan * 0.8));
			g.connect(p);
			p.connect(this.out);
		} else {
			g.connect(this.out);
		}
		if (echo) g.connect(this.echo);
	}

	/** The long, low rumble that follows a grand burst. */
	private rumble(when: number) {
		const c = this.ctx!;
		const src = c.createBufferSource();
		src.buffer = this.noiseBuffer();
		const low = c.createBiquadFilter();
		low.type = 'lowpass';
		low.frequency.value = 160;
		const g = c.createGain();
		g.gain.setValueAtTime(0, when);
		g.gain.linearRampToValueAtTime(0.18, when + 0.9);
		g.gain.exponentialRampToValueAtTime(0.0001, when + 3.4);
		src.connect(low).connect(g).connect(this.out);
		src.start(when, Math.random() * 0.5);
		src.stop(when + 3.5);
	}

	/** A way out at a place from left to right, for the kite sounds. */
	private held: { src: AudioBufferSourceNode; gain: GainNode; pan: StereoPannerNode | null } | null = null;

	/**
	 * The sound of a kite being swept across the sky: a soft, broad rustle, as of cloth, that swells and ebbs with a fine
	 * crackle in it. Asked for on every frame in which the held kite is moving; it fades out as soon as the asking stops.
	 */
	private drone(pan: number, loud: number) {
		const c = this.ctx!;
		if (!this.engineNote) {
			// a small propeller engine far off: two slightly different low notes, chopped by the turning blades
			const low = c.createBiquadFilter();
			low.type = 'lowpass';
			low.frequency.value = 420;
			const chop = c.createGain();
			chop.gain.value = 0.7;
			const gain = c.createGain();
			gain.gain.value = 0;
			const panner = c.createStereoPanner ? c.createStereoPanner() : null;
			for (const [type, hz] of [['sawtooth', 92], ['triangle', 93.3]] as const) {
				const o = c.createOscillator();
				o.type = type;
				o.frequency.value = hz;
				o.connect(low);
				o.start();
			}
			const blades = c.createOscillator();
			blades.frequency.value = 23;
			const depth = c.createGain();
			depth.gain.value = 0.3;
			blades.connect(depth).connect(chop.gain);
			blades.start();
			low.connect(chop).connect(gain);
			if (panner) gain.connect(panner).connect(this.out);
			else gain.connect(this.out);
			this.engineNote = { gain, pan: panner };
		}
		// asked for every frame while the plane is up; when the asking stops it fades away by itself
		const t = c.currentTime;
		const g = this.engineNote.gain.gain;
		this.engineNote.pan?.pan.setTargetAtTime(pan, t, 0.1);
		g.cancelScheduledValues(t);
		g.setTargetAtTime(0.035 * loud, t, 0.2);
		g.setTargetAtTime(0, t + 0.25, 0.3);
	}

	private heldFlutter(pan: number, size: number, loud: number) {
		const c = this.ctx!;
		if (!this.held) {
			const rate = c.sampleRate;
			const buf = c.createBuffer(1, rate * 4, rate);
			const d = buf.getChannelData(0);
			const step = Math.round(rate * 0.045); // the crackle: a new strength this often
			let from = 0.7, to = 0.7, b0 = 0, b1 = 0, b2 = 0;
			for (let i = 0; i < d.length; i++) {
				if (i % step === 0) {
					from = to;
					to = 0.45 + Math.random() * 0.75;
				}
				// noise with its weight spread evenly over low and high (pink)
				const white = Math.random() * 2 - 1;
				b0 = 0.99765 * b0 + white * 0.099046;
				b1 = 0.963 * b1 + white * 0.2965164;
				b2 = 0.57 * b2 + white * 1.0526913;
				const t = i / d.length; // whole turns over the loop, so that it joins without a step
				const swell = 0.75 + 0.18 * Math.sin(2 * Math.PI * 5 * t) + 0.1 * Math.sin(2 * Math.PI * 9 * t + 1.3);
				d[i] = (b0 + b1 + b2 + white * 0.1848) * 0.2 * swell * (from + (to - from) * ((i % step) / step));
			}
			const src = c.createBufferSource();
			src.buffer = buf;
			src.loop = true;
			const gain = c.createGain();
			gain.gain.value = 0;
			const panner = c.createStereoPanner ? c.createStereoPanner() : null;
			const body = c.createBiquadFilter(); // cloth has no rumble
			body.type = 'highpass';
			body.frequency.value = 140;
			const air = c.createBiquadFilter(); // and a little sparkle on top, as the reference has
			air.type = 'highshelf';
			air.frequency.value = 3000;
			air.gain.value = 4;
			src.connect(body).connect(air).connect(gain);
			if (panner) gain.connect(panner).connect(this.out);
			else gain.connect(this.out);
			src.start();
			this.held = { src, gain, pan: panner };
		}
		const t = c.currentTime;
		const g = this.held.gain.gain;
		this.held.pan?.pan.setTargetAtTime(pan, t, 0.05);
		this.held.src.playbackRate.setTargetAtTime(1.07 - 0.14 * size, t, 0.05); // a bigger kite beats a little slower
		g.cancelScheduledValues(t);
		g.setValueAtTime(g.value, t);
		g.setTargetAtTime(0.04 * loud, t, 0.05);
		g.setTargetAtTime(0, t + 0.15, 0.05);
	}

	/**
	 * A spinning kite: a small taut cowbell jingling about. Short clinks at uneven moments, each ringing briefly on the same few
	 * pitches, thickest in the middle of the spin.
	 */
	private jingle(when: number, pan: number, size: number) {
		const c = this.ctx!;
		const rate = c.sampleRate;
		const buf = c.createBuffer(1, Math.ceil(rate * 1.7), rate);
		const d = buf.getChannelData(0);
		const bell = [[1030, 1], [2520, 0.85], [2690, 0.5], [4800, 0.2], [5100, 0.14]]; // pitch and strength
		for (let at = 0.02; at < 1.5; at += 0.04 + Math.random() * 0.09) {
			const strength = (0.25 + 0.75 * Math.random() ** 2) * (0.5 + 0.5 * Math.sin((Math.PI * at) / 1.6));
			const ring = 0.012 + Math.random() * 0.022; // seconds for a clink to fall to about a third
			const bend = 0.985 + Math.random() * 0.03;
			const from = Math.floor(at * rate);
			const phases = bell.map(() => Math.random() * 0.6);
			for (let i = 0; i < rate * ring * 6 && from + i < d.length; i++) {
				const t = i / rate;
				let v = 0;
				bell.forEach(([hz, amp], n) => (v += amp * Math.sin(2 * Math.PI * hz * bend * t + phases[n]) * Math.exp(-t / (hz > 4000 ? ring * 0.5 : ring))));
				d[from + i] += v * strength * Math.min(1, t / 0.0015);
			}
		}
		const src = c.createBufferSource();
		src.buffer = buf;
		src.playbackRate.value = 1.06 - 0.09 * size; // a bigger kite rings a little lower
		const g = c.createGain();
		g.gain.value = 0.022;
		src.connect(g).connect(this.placed(pan));
		src.start(when);
	}

	private placed(pan: number): AudioNode {
		const c = this.ctx!;
		if (!c.createStereoPanner) return this.out;
		const p = c.createStereoPanner();
		p.pan.value = pan;
		p.connect(this.out);
		return p;
	}

	/**
	 * A kite's paper fluttering: a quick run of beats, about fourteen a second, that swells and dies away. Each beat is plain
	 * hiss with a sharp start and a soft fall. No two runs are quite alike.
	 */
	private flutter(when: number, pan: number, size: number, loud: number) {
		const c = this.ctx!;
		const rate = c.sampleRate;
		const gap = 0.066 + 0.01 * size; // a bigger kite beats a little slower
		const beats = [0.3, 0.7, 0.85, 1, 0.8, 0.6, 0.4, 0.25, 0.14, 0.08];
		const buf = c.createBuffer(1, Math.ceil(rate * (gap * beats.length + 0.15)), rate);
		const d = buf.getChannelData(0);
		let start = 0.04;
		let strength = 0;
		let next = 0;
		let since = 0;
		for (let i = 0; i < d.length; i++) {
			const t = i / rate;
			if (next < beats.length && t >= start) {
				strength = beats[next++] * (0.85 + Math.random() * 0.3);
				since = start;
				start += gap * (0.93 + Math.random() * 0.14);
			}
			const age = t - since;
			const shape = Math.min(1, age / 0.006) * Math.exp(-age / 0.075);
			const fade = Math.min(1, (d.length - i) / (rate * 0.05));
			d[i] = (Math.random() * 2 - 1) * strength * shape * fade;
		}
		const src = c.createBufferSource();
		src.buffer = buf;
		const g = c.createGain();
		g.gain.value = 0.06 * loud;
		src.connect(g).connect(this.placed(pan));
		src.start(when);
	}

	/** A thread cut: a short, dry snip, two tiny bites of noise like a pair of scissors closing. No echo. */
	private snip(when: number, pan: number) {
		const c = this.ctx!;
		const out = this.placed(pan);
		[[0, 0.09, 3400], [0.045, 0.14, 2600]].forEach(([after, level, pitch]) => {
			const t = when + after;
			const src = c.createBufferSource();
			src.buffer = this.noiseBuffer();
			const band = c.createBiquadFilter();
			band.type = 'bandpass';
			band.frequency.value = pitch;
			band.Q.value = 2.2;
			const g = c.createGain();
			g.gain.setValueAtTime(0, t);
			g.gain.linearRampToValueAtTime(level, t + 0.001);
			g.gain.exponentialRampToValueAtTime(0.0001, t + 0.022);
			src.connect(band).connect(g).connect(out);
			src.start(t, Math.random() * 3);
			src.stop(t + 0.03);
		});
	}

	private noiseBuffer(): AudioBuffer {
		const c = this.ctx!;
		if (!this.noise) {
			const len = c.sampleRate * 4;
			this.noise = c.createBuffer(1, len, c.sampleRate);
			const d = this.noise.getChannelData(0);
			for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
		}
		return this.noise;
	}

	/** A soft low note in answer to a touch of the picture. */
	touch(nx: number) {
		if (!this.ctx || !this.on) return;
		const sc = this.sound.scale;
		const ratio = sc[Math.min(sc.length - 1, Math.max(0, Math.floor(nx * sc.length)))];
		this.bell(this.root * 2 * ratio, 0.06, (nx - 0.5) * 1.2, this.ctx.currentTime);
	}

	/** A single soft bell-like note. Sometimes it scoops up to its pitch. */
	private bell(freq: number, level: number, pan: number, when: number) {
		const c = this.ctx!;
		const decay = this.sound.bell.decay;
		const g = c.createGain();
		g.gain.setValueAtTime(0, when);
		g.gain.linearRampToValueAtTime(level, when + 0.07);
		g.gain.exponentialRampToValueAtTime(0.0001, when + decay);
		const p = c.createStereoPanner ? c.createStereoPanner() : null;
		if (p) {
			p.pan.value = Math.max(-1, Math.min(1, pan));
			g.connect(p);
			p.connect(this.out);
		} else {
			g.connect(this.out);
		}
		g.connect(this.echo);
		const scoop = Math.random() < 0.5;
		for (const [ratio, amp] of this.sound.bell.partials) {
			const o = c.createOscillator();
			o.type = 'sine';
			if (scoop) {
				o.frequency.setValueAtTime(freq * ratio * 0.985, when);
				o.frequency.exponentialRampToValueAtTime(freq * ratio, when + 0.5);
			} else {
				o.frequency.setValueAtTime(freq * ratio, when);
			}
			const a = c.createGain();
			a.gain.value = amp;
			o.connect(a).connect(g);
			o.start(when);
			o.stop(when + decay + 0.2);
		}
	}

	/** A soft, low thump, like a distant shell going off. */
	private thump(freq: number, level: number, when: number) {
		const c = this.ctx!;
		const o = c.createOscillator();
		o.type = 'sine';
		const f = Math.max(45, Math.min(90, freq / 6));
		o.frequency.setValueAtTime(f * 2, when);
		o.frequency.exponentialRampToValueAtTime(f, when + 0.18);
		const g = c.createGain();
		g.gain.setValueAtTime(0, when);
		g.gain.linearRampToValueAtTime(level * 2.4, when + 0.012);
		g.gain.exponentialRampToValueAtTime(0.0001, when + 0.7);
		o.connect(g).connect(this.out);
		o.start(when);
		o.stop(when + 0.8);
	}

	/** A crackle of tiny pops, like sparks dying away (glitter falling, the Brocade's tails). */
	private crackle(level: number, when: number, count = 9, step = 0.09) {
		if (this.crackleStyle() === 'scratchy') {
			this.crackleScratchy(level, when, count, step);
			return;
		}
		// "Realistic": sharp short clicks mixed with very faint ones, the whole run fading out (and, on trial, through the echo)
		const bus = this.ctx!.createGain();
		bus.connect(this.out);
		if (CRACKLE_ECHO) bus.connect(this.echo);
		for (let i = 0; i < count; i++) {
			const t = when + 0.1 + i * step + Math.random() * step * 0.7;
			const fade = Math.exp((-2 * i) / count);
			const sharp = Math.random() < 0.4;
			this.click(t, level * (sharp ? 0.45 : 0.07) * fade * (0.7 + 0.5 * Math.random()), bus);
			if (Math.random() < 0.25) this.click(t + 0.015 + Math.random() * 0.03, level * 0.07 * fade, bus);
		}
	}

	/** A faint crackle of tiny pops, like sparks dying away: the "Scratchy" set. */
	private crackleScratchy(level: number, when: number, count = 9, step = 0.09) {
		const c = this.ctx!;
		const src = c.createBufferSource();
		src.buffer = this.noiseBuffer();
		const band = c.createBiquadFilter();
		band.type = 'bandpass';
		band.frequency.value = this.sound.distant ? 3400 : 4800;
		band.Q.value = 0.9;
		const g = c.createGain();
		g.gain.setValueAtTime(0, when);
		let end = when;
		for (let i = 0; i < count; i++) {
			const t = when + 0.1 + i * step + Math.random() * step * 0.7;
			g.gain.setValueAtTime(level * 0.5 * (1 - i / (count + 2)), t);
			g.gain.exponentialRampToValueAtTime(0.0001, t + 0.035);
			end = t + 0.05;
		}
		src.connect(band).connect(g).connect(this.out);
		src.start(when, Math.random() * 0.5);
		src.stop(end + 0.1);
	}

	/** Stop everything and free the audio device (when leaving the page). */
	close() {
		this.on = false;
		this.ctx?.close();
		this.ctx = null;
		this.pad = null;
		this.air = null;
	}
}
