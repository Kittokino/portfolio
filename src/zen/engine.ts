// The Zen page's engine: a render loop, a breathing clock and a soft "attractor" that the
// pointer, a finger or the arrow keys move. A theme draws each frame and reads those.
import type { Palette } from './palettes';
import { Score, type FxEvent, type NoteEvent, type Soundtrack } from './score';

export interface Frame {
	ctx: CanvasRenderingContext2D;
	w: number; // canvas size in CSS pixels
	h: number;
	dt: number; // seconds since the last frame, already scaled by the speed
	t: number; // seconds of animation time
	breath: number; // 0 (breathed out) to 1 (breathed in), smooth
	ax: number; // the attractor, in CSS pixels
	ay: number;
	/** 0 to 1: how far the picture has pulled back after a click (like a Mimosa leaf folding). */
	retreat: number;
	/** 0 to 1: how far the picture has been "pulled up" toward the pointer by the scroll wheel. */
	bloom: number;
	palette: Palette;
	calm: boolean;
	/** The pointer's real position (not the lagging focus point), and whether it has moved lately (so a hover is meant). */
	px: number;
	py: number;
	pointerIn: boolean;
	/** Ask for a note to be played (and heard, if sound is on), for example when the wheel launches a firework. */
	play(pan: number, pitch: number, level?: number, delay?: number): void;
	/** Make a sound of the picture's own (a distant firework), heard after ev.delay seconds. */
	fx(ev: FxEvent): void;
}

/** A theme's own setting, shown as one button in the control bar that steps through its states (the fireworks' wind). */
export interface ThemeSetting {
	id: string;
	/** The setting's name, for the button's label ("Wind"). */
	name: string;
	/** The states in the order the button steps through them; the first is where every visit starts. */
	states: { id: string; name: string }[];
	/** Pressing Esc returns the setting to its first state (the telescope: back to off). */
	escapes?: boolean;
	/** For an off/on setting: the thing the button turns on and off ("lanterns"), so the label reads like the other buttons ("Turn lanterns on"). */
	toggle?: string;
}

export interface Theme {
	name: string;
	/** Start over at this size. The theme clears the canvas itself. */
	reset(ctx: CanvasRenderingContext2D, w: number, h: number, palette: Palette): void;
	draw(f: Frame): void;
	/**
	 * Optional: draw something on a separate transparent layer above the picture. The layer is cleared every frame, so
	 * what is drawn on it never leaves ghosts (the main canvas keeps its old drawing and fades it slowly).
	 */
	overlay?(ctx: CanvasRenderingContext2D, f: Frame): void;
	/** A note has been scored: the picture may answer it (a burst, a ring, a streak). It is heard after ev.delay seconds. */
	note?(ev: NoteEvent, f: Frame): void;
	/**
	 * What the mouse does can differ from theme to theme (and is not explained to the visitor). By default a click pulls the
	 * picture back like a Mimosa leaf and the wheel pulls it open and lets go. A theme can take over:
	 * click: 'custom' hands every click to the theme's click(); wheel: 'accelerate' makes the whole animation run faster
	 * while the wheel is turned (up to about two and a half times), easing back by itself; wheel: 'zoom' zooms the picture in toward
	 * the pointer (up to about 1.8 times) and eases back by itself.
	 */
	gestures?: { click?: 'custom'; wheel?: 'accelerate' | 'zoom' | 'custom'; drag?: boolean };
	/**
	 * With `drag: true`, pressing and dragging calls drag(dx, dy) with the movement in pixels (and a press that does not
	 * move is delivered to click() when it is released, not when it is pressed). The arrow keys also call drag(). With
	 * `wheel: 'custom'` every wheel turn goes to wheel(deltaY, x, y) and the engine does nothing else with it.
	 */
	drag?(dx: number, dy: number, f: Frame, fromKey?: boolean): void;
	/** With `drag: true`: a press has begun on the picture, here. */
	press?(x: number, y: number): void;
	/** With `drag: true`: the press has been let go (called after the last of its movement). */
	release?(): void;
	wheel?(deltaY: number, x: number, y: number, f: Frame): void;
	click?(x: number, y: number, f: Frame): void;
	/**
	 * The name of what is under the pointer, or null (27 Nov 2026): shown as a small label while the animation is paused, so that a
	 * visitor can find out what a frozen figure is. The theme answers from the positions it drew last.
	 */
	nameAt?(x: number, y: number): string | null;
	/**
	 * A short line of technical data about the view, shown small in the top right corner while it is drawn (2 Dec 2026): the Geminids give
	 * where the gaze points ("Azimuth 85°, altitude 38°"). Null (or no method) shows nothing.
	 */
	status?(): string | null;
	/** The visitor chose another state of the theme's own setting (see ThemeSetting). */
	applySetting?(state: string): void;
}

// One full breath. Breathing in is shorter than breathing out, which is calming.
const BREATH_SECONDS = 10.5;
const INHALE_SHARE = 0.4;
const ease = (x: number) => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, x)));
export function breathAt(t: number): number {
	const p = (t % BREATH_SECONDS) / BREATH_SECONDS;
	return p < INHALE_SHARE ? ease(p / INHALE_SHARE) : 1 - ease((p - INHALE_SHARE) / (1 - INHALE_SHARE));
}
/** True during the first moment of breathing in. */
export function inhaleStarted(prev: number, now: number): boolean {
	return Math.floor(prev / BREATH_SECONDS) !== Math.floor(now / BREATH_SECONDS);
}

/** How long without pointer movement before the pattern drifts back to the middle. */
const IDLE_MS = 2500;
/** After arriving (or changing theme) the picture stays at the middle for this long, ignoring the pointer. */
const ARRIVE_SECONDS = 4;
/** After that, how long the pointer's pull takes to fade in to full strength each time the pointer is picked up. */
const ENGAGE_SECONDS = 3.5;

export class ZenEngine {
	canvas: HTMLCanvasElement;
	ctx: CanvasRenderingContext2D;
	/** A transparent layer above the main canvas, cleared every frame (see Theme.overlay). */
	private overlayCanvas: HTMLCanvasElement;
	private octx: CanvasRenderingContext2D;
	private overlayDirty = false;
	theme: Theme;
	palette: Palette;
	score: Score;
	playing = true;
	calm = false;
	/** Called for every note the score places, so the sound can play it. */
	onNote?: (ev: NoteEvent) => void;
	/** Called for every sound the picture makes by itself (see FxEvent). */
	onFx?: (ev: FxEvent) => void;
	/** Called when the picture is clicked (so the sound can answer). */
	onPoke?: (nx: number) => void;
	/** Called every frame with the breath and the attractor (0 to 1 across the window). */
	onFrame?: (breath: number, nx: number, ny: number, t: number, prevT: number) => void;
	/** Called with the name under the pointer while paused (or null when there is none or the animation plays); hold: a tap, shown for a few seconds. */
	onName?: (name: string | null, x: number, y: number, hold: boolean, touch?: boolean) => void;
	private nameShown = false;
	/** Called with the theme's readout line when it changes (null when there is none). */
	onStatus?: (text: string | null) => void;
	private lastStatus: string | null = null;

	private w = 0;
	private h = 0;
	private t = 0;
	private last = 0;
	private raf = 0;
	private hidden = false;
	private ax = 0;
	private ay = 0;
	private tx = 0;
	private ty = 0;
	private lastMove = -1e9;
	private engage = 0; // 0 to 1: how fully the pointer's pull has faded in
	private retreat = 0;
	private retreatTarget = 0;
	private retreatHold = 0;
	private bloom = 0;
	private bloomTarget = 0;
	private bloomStart = 0;
	private cooldownUntil = 0;
	private clicks: { x: number; y: number }[] = [];
	private released = false;
	private drags: { dx: number; dy: number; key?: boolean }[] = [];
	private rawX = 0;
	private rawY = 0;
	private wheels: { dy: number; x: number; y: number }[] = [];
	private press: { id: number; x0: number; y0: number; lx: number; ly: number; moved: boolean } | null = null;
	private zoomAt: [number, number] = [0, 0];

	constructor(canvas: HTMLCanvasElement, theme: Theme, soundtrack: Soundtrack, root: number, palette: Palette) {
		this.canvas = canvas;
		this.score = new Score(soundtrack, root);
		this.ctx = canvas.getContext('2d', { alpha: false })!;
		this.overlayCanvas = document.createElement('canvas');
		this.overlayCanvas.setAttribute('aria-hidden', 'true');
		Object.assign(this.overlayCanvas.style, { position: 'fixed', inset: '0', zIndex: '0', pointerEvents: 'none', display: 'block' });
		canvas.after(this.overlayCanvas);
		this.octx = this.overlayCanvas.getContext('2d')!;
		this.theme = theme;
		this.palette = palette;
		this.resize();
		window.addEventListener('resize', () => this.resize());
		document.addEventListener('visibilitychange', () => {
			this.hidden = document.hidden;
			this.schedule();
		});
		window.addEventListener('pointermove', (e) => {
			this.aim(e.clientX, e.clientY);
			this.hoverName(e, false);
		});
		// the pointer left the window, or the window lost focus: go back to the middle now
		document.documentElement.addEventListener('mouseleave', () => this.letGo());
		window.addEventListener('blur', () => this.letGo());
		window.addEventListener('pointerdown', (e) => {
			this.aim(e.clientX, e.clientY);
			if (e.pointerType === 'touch') this.hoverName(e, true); // a tap on a frozen figure shows its name for a few seconds
			// a poke on the picture (not on a control, a link or the header and footer) makes it pull back
			if (!(e.target as HTMLElement).closest('button, a, input, dialog, .zen-dock, header, footer')) {
				if (this.theme.gestures?.drag) {
					// wait to see whether this is a drag or a click
					this.theme.press?.(e.clientX, e.clientY);
					this.press = { id: e.pointerId, x0: e.clientX, y0: e.clientY, lx: e.clientX, ly: e.clientY, moved: false };
				} else if (this.theme.gestures?.click === 'custom') this.clicks.push({ x: e.clientX, y: e.clientY });
				else this.poke();
			}
		});
		window.addEventListener('pointermove', (e) => {
			const p = this.press;
			if (!p || e.pointerId !== p.id) return;
			if (!p.moved && Math.hypot(e.clientX - p.x0, e.clientY - p.y0) > 6) p.moved = true;
			if (p.moved) this.drags.push({ dx: e.clientX - p.lx, dy: e.clientY - p.ly });
			p.lx = e.clientX;
			p.ly = e.clientY;
		});
		const release = (e: PointerEvent) => {
			const p = this.press;
			if (!p || e.pointerId !== p.id) return;
			this.press = null;
			this.released = true;
			if (!p.moved && e.type === 'pointerup' && this.theme.gestures?.click === 'custom') this.clicks.push({ x: e.clientX, y: e.clientY });
		};
		window.addEventListener('pointerup', release);
		window.addEventListener('pointercancel', release);
		window.addEventListener('wheel', (e) => this.onWheel(e), { passive: false });
		window.addEventListener('keydown', (e) => this.onKey(e));
		this.schedule();
	}

	/** While paused, asks the theme what is under the pointer and tells whoever shows the label (see onName). */
	private hoverName(e: PointerEvent, hold: boolean) {
		if (!this.onName) return;
		const hide = () => {
			if (this.nameShown) {
				this.nameShown = false;
				this.onName?.(null, 0, 0, false);
			}
		};
		if (this.playing || !this.theme.nameAt) return hide();
		const over = (e.target as HTMLElement | null)?.closest?.('button, a, input, dialog, .zen-dock, header, footer');
		const name = over ? null : this.theme.nameAt(e.clientX, e.clientY);
		if (!name) return hide();
		this.nameShown = true;
		this.onName(name, e.clientX, e.clientY, hold, e.pointerType === 'touch');
	}

	private letGo() {
		this.lastMove = -1e9;
	}

	private aim(x: number, y: number) {
		this.rawX = x;
		this.rawY = y;
		this.tx = x;
		this.ty = y;
		this.lastMove = performance.now();
	}

	/** Pull back quickly, as a Mimosa leaf folds when it is touched, then come out again gently. */
	private poke() {
		this.retreatTarget = 1;
		this.retreatHold = 0.3;
		this.onPoke?.(this.tx / (this.w || 1));
	}

	/** The wheel pulls the picture up toward the pointer. It lets go by itself, and a long unbroken scroll is cut short. */
	private onWheel(e: WheelEvent) {
		if (e.ctrlKey) return; // leave the browser's zoom alone
		if ((e.target as HTMLElement | null)?.closest?.('dialog')) return; // a window is open: let it scroll
		e.preventDefault();
		if (this.theme.gestures?.wheel === 'custom') {
			this.wheels.push({ dy: e.deltaY, x: e.clientX, y: e.clientY });
			return;
		}
		const now = performance.now();
		if (now < this.cooldownUntil) return;
		if (this.bloomTarget <= 0) this.bloomStart = now;
		this.bloomTarget = Math.min(1, this.bloomTarget + (Math.min(Math.abs(e.deltaY), 100) / 100) * 0.3);
		if (now - this.bloomStart > 2500) {
			// scrolled without a break for too long: let go, and ignore the wheel for a moment
			this.bloomTarget = 0;
			this.cooldownUntil = now + 2500;
		}
	}

	private onKey(e: KeyboardEvent) {
		const step = 0.07;
		const d: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
		const dir = d[e.key];
		if (!dir || e.altKey || e.ctrlKey || e.metaKey) return;
		if (document.querySelector('dialog[open]')) return; // a window is open: the arrow keys scroll it
		const el = e.target as HTMLElement;
		if (el && el !== document.body && el.tagName !== 'CANVAS' && el.closest('input, select, textarea, [role="slider"]')) return;
		e.preventDefault();
		if (this.theme.gestures?.drag) {
			this.drags.push({ dx: dir[0] * 28, dy: dir[1] * 28, key: true }); // the arrow keys turn the gaze, a little at a time
			return;
		}
		this.aim(Math.min(this.w, Math.max(0, this.tx + dir[0] * this.w * step)), Math.min(this.h, Math.max(0, this.ty + dir[1] * this.h * step)));
	}

	resize() {
		const coarse = window.matchMedia('(pointer: coarse)').matches;
		const dpr = Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 2);
		this.w = window.innerWidth;
		this.h = window.innerHeight;
		this.canvas.width = Math.round(this.w * dpr);
		this.canvas.height = Math.round(this.h * dpr);
		this.canvas.style.width = this.w + 'px';
		this.canvas.style.height = this.h + 'px';
		this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		this.overlayCanvas.width = this.canvas.width;
		this.overlayCanvas.height = this.canvas.height;
		this.overlayCanvas.style.width = this.w + 'px';
		this.overlayCanvas.style.height = this.h + 'px';
		this.octx.setTransform(dpr, 0, 0, dpr, 0, 0);
		if (!this.lastMove || this.lastMove < 0) {
			this.tx = this.ax = this.w / 2;
			this.ty = this.ay = this.h / 2;
		}
		this.theme.reset(this.ctx, this.w, this.h, this.palette);
		if (!this.playing) this.step(0.016, 1);
	}

	/** Change theme: a new picture, a new score (the music starts again from its beginning), and the key for the month. */
	setTheme(theme: Theme, soundtrack: Soundtrack, root: number) {
		this.theme = theme;
		this.lastStatus = null;
		this.onStatus?.(null); // the old theme's readout goes; the new theme's appears with its first frame
		this.score = new Score(soundtrack, root);
		this.t = 0;
		this.canvas.style.transform = ''; // end any zoom from the last theme
		this.theme.reset(this.ctx, this.w, this.h, this.palette);
	}

	setRoot(root: number) {
		this.score.setRoot(root);
	}

	setPalette(p: Palette) {
		this.palette = p; // the theme fades into it as it draws
	}

	setPlaying(on: boolean) {
		this.playing = on;
		if (on && this.nameShown) {
			this.nameShown = false;
			this.onName?.(null, 0, 0, false); // it plays again: the label goes
		}
		this.schedule();
	}

	private schedule() {
		cancelAnimationFrame(this.raf);
		if (this.playing && !this.hidden) {
			this.last = performance.now();
			this.raf = requestAnimationFrame(this.loop);
		}
	}

	private loop = (now: number) => {
		this.raf = requestAnimationFrame(this.loop);
		const real = (now - this.last) / 1000;
		if (real < 0.022) return; // about 45 frames a second at most
		this.last = now;
		this.step(Math.min(real, 0.05), this.calm ? 0.5 : 1);
	};

	private step(realDt: number, speed: number) {
		// the wheel pulls the picture open (or, in some themes, speeds the animation up); a click folds it. Both let go by themselves.
		const zoomMode = this.theme.gestures?.wheel === 'zoom';
		this.bloomTarget = Math.max(0, this.bloomTarget - realDt * (zoomMode ? 0.4 : 0.7));
		this.bloom += (this.bloomTarget - this.bloom) * (1 - Math.exp(-realDt * 3));
		const boost = this.theme.gestures?.wheel === 'accelerate' ? 1 + 1.5 * this.bloom : 1;
		// zoom: the browser scales the whole canvas, which is smooth and cheap. The point it zooms toward stays still while zoomed.
		if (zoomMode) {
			if (this.bloom < 0.03) this.zoomAt = [this.tx, this.ty];
			this.canvas.style.transformOrigin = `${this.zoomAt[0]}px ${this.zoomAt[1]}px`;
			this.canvas.style.transform = this.bloom > 0.003 ? `scale(${1 + 0.8 * this.bloom})` : '';
		}
		const dt = realDt * speed * boost;
		const prevT = this.t;
		this.t += dt;
		// With no pointer movement for a couple of seconds, or when the pointer leaves the window or the
		// window loses focus, the pattern drifts slowly back to the middle (with a faint sway so it stays alive).
		// For the first few seconds after arriving, the picture stays at the middle whatever the pointer does, so it never
		// starts by darting toward wherever the pointer happened to be. After that, the pointer's pull fades in slowly each
		// time it is picked up again (see `engage`), so the picture drifts out from the middle instead of jumping.
		const idle = this.t < ARRIVE_SECONDS || performance.now() - this.lastMove > IDLE_MS;
		if (idle) this.engage = 0;
		else this.engage = Math.min(1, this.engage + realDt / ENGAGE_SECONDS);
		if (idle) {
			this.tx = this.w / 2 + this.w * 0.03 * Math.sin(this.t * 0.07);
			this.ty = this.h / 2 + this.h * 0.03 * Math.sin(this.t * 0.053 + 1);
		}
		// click: pull back fast, hold a moment, then ease out slowly
		if (this.retreatHold > 0) this.retreatHold -= realDt;
		else this.retreatTarget = 0;
		this.retreat += (this.retreatTarget - this.retreat) * (1 - Math.exp(-realDt * (this.retreatTarget > this.retreat ? 14 : 0.75)));
		// follow the pointer briskly, but drift back to the middle slowly and gently
		const k = 1 - Math.exp(-realDt * (idle ? 0.7 : 0.5 + 2.7 * this.engage));
		this.ax += (this.tx - this.ax) * k;
		this.ay += (this.ty - this.ay) * k;
		const breath = breathAt(this.t);
		const frame: Frame = {
			ctx: this.ctx,
			w: this.w,
			h: this.h,
			dt,
			t: this.t,
			breath,
			ax: this.ax,
			ay: this.ay,
			retreat: this.retreat,
			bloom: this.bloom,
			px: this.rawX,
			py: this.rawY,
			pointerIn: performance.now() - this.lastMove < 5000,
			palette: this.palette,
			calm: this.calm,
			play: (pan, pitch, level = 0.05, delay) => this.onNote?.(this.score.cast(pan, pitch, level, this.t, delay)),
			fx: (ev) => this.onFx?.(ev),
		};
		// clicks that a theme has taken over
		for (const d of this.drags.splice(0)) this.theme.drag?.(d.dx, d.dy, frame, d.key);
		if (this.released) {
			this.released = false;
			this.theme.release?.();
		}
		for (const wh of this.wheels.splice(0)) this.theme.wheel?.(wh.dy, wh.x, wh.y, frame);
		for (const c of this.clicks.splice(0)) this.theme.click?.(c.x, c.y, frame);
		// the score places its notes; the picture answers each one, and the sound plays it
		for (const ev of this.score.update(this.t)) {
			this.theme.note?.(ev, frame);
			this.onNote?.(ev);
		}
		this.theme.draw(frame);
		if (this.onStatus) {
			// a theme's technical readout (the Geminids' gaze), passed on only when it changes
			const s = this.theme.status?.() ?? null;
			if (s !== this.lastStatus) {
				this.lastStatus = s;
				this.onStatus(s);
			}
		}
		if (this.theme.overlay) {
			this.octx.clearRect(0, 0, this.w, this.h);
			this.theme.overlay(this.octx, frame);
			this.overlayDirty = true;
		} else if (this.overlayDirty) {
			this.octx.clearRect(0, 0, this.w, this.h);
			this.overlayDirty = false;
		}
		this.onFrame?.(breath, this.ax / this.w, this.ay / this.h, this.t, prevT);
	}
}
