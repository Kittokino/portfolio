// The hint that plays once when the Zen page has loaded (8 Dec 2026), after friends found the page's interactions hard to discover.
//
// In the middle of the sky an outline mouse fades in (on a touch screen, a pointing hand), shows "1x" with one click, "5x" with five quick
// clicks, "drag" with the button held and four chevrons round it (the corners of a square turned 45 degrees), and then the line
// "Play around, discover hidden interactions". It is drawn in the muted grey of the page's text, with the same line weight everywhere.
// It begins a little after the page has fully loaded (START_DELAY, so that a first-time visitor can take in the sky), lasts about
// eight seconds, and goes at once at the first click, touch, key press or wheel turn. Moving the pointer does NOT stop it (Supreo, 9 Dec 2026:
// it ended too soon; let it play its full duration).
// It plays once per page load (nothing is stored), not on the January teaser, and with reduced motion it shows the picture and the line
// still, without the clicks. It is decoration (hidden from screen readers; the page's hidden description says the same in words) and the
// pointer passes through it. Designed with Supreo in chat (drawn and approved before it was built).

// the page's "soft text" colour (--text-soft on the Zen page, #c3c7bf), read from the page so that there is one source; the fallback is the same value
const GREY = (typeof document !== 'undefined' && getComputedStyle(document.body).getPropertyValue('--text-soft').trim()) || '#c3c7bf';
const LINE = 'Play around, discover hidden interactions';
const LINE2 = 'Click the theme name for suggestions'; // under the first line, dimmer (the muted grey); it points to the About window's "Things to try"
const LINE2_TOUCH = 'Tap the theme name for suggestions';

// the timing, in milliseconds from the start of the fade-in (tune here)
const START_DELAY = 750; // after the page has loaded (1500 at first, then 600; 750 at Supreo's word, 8 Dec 2026: not too soon either)
const FADE_IN = 0.5; // seconds
const FADE_OUT = 1.25; // seconds, when it ends by itself (it dissolves gently into the sky; 0.75 at first, 1.25 from 10 Dec 2026 at Supreo's word); at a click or a key press it goes faster, in 0.35
const PICTURE_W = 125; // the picture's size in px: 147 x 155 before, 15 % smaller from 10 Dec 2026 at Supreo's word (the labels and lines keep their 15 px); it includes room for the outer marks
const PICTURE_H = 132;
const TEXT_SIZE = '0.9375rem'; // the labels and the line: 15 px, the size of the page's own text (the theme name, the month, the footer), at Supreo's word (9 Dec 2026; 13.6 px was too small and 20 px too big)
const THICK = 3.2; // the line width of the three click marks and the four chevrons (the mouse's own outline stays 2.2)
const LABEL_FADE = 200; // ms: the label dims, changes and comes back (a short cross-fade, 10 Dec 2026)
const T_ONE = 700; // "1x" appears
const CLICK_AFTER = 350; // the click comes this long after its label appears
const T_FIVE = 2300; // "5x" appears; its five flashes start CLICK_AFTER later, 240 ms apart
const T_DRAG = 4800; // "drag": the button held, the chevrons
const T_LINE = 6800; // the first line
const LINE2_DELAY = 800; // ms after the first line that the second line fades in; 0 makes the two appear together (Supreo first asked for that, then wanted to see this delay; 10 Dec 2026)
const T_END = 9800; // everything fades (about 10.5 s in all; it was 13.3 s, then trimmed on 10 Dec 2026 at Supreo's word: too long to watch)

// The outline mouse, in units where the body is 52 wide and 84 tall at (4, 4). The fill is the left button, held; the marks are the
// three click marks (one left, one up, one at 45 degrees, all fanning from the button's middle, 12 units off the body, 15 long, drawn thicker than the outline, 9 Dec 2026); the chevrons sit
// at the corners of a square turned 45 degrees round the middle of the mouse.
const MOUSE = `
<g fill="none" stroke="${GREY}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
<rect x="4" y="4" width="52" height="84" rx="26"/>
<path d="M4 40H56M30 4V14M30 30V40"/>
<rect x="26" y="14" width="8" height="16" rx="4"/>
<path data-p="fill" d="M30 4A26 26 0 0 0 4 30V40H30Z" fill="${GREY}" fill-opacity="0.45" stroke="none"/>
<path data-p="marks" stroke-width="${THICK}" d="M-8 21H-23M17 -4V-19M-0.7 3.3L-11.3 -7.3"/>
<path data-p="chev" stroke-width="${THICK}" d="M22 -14L30 -22L38 -14M90 38L98 46L90 54M22 106L30 114L38 106M-30 38L-38 46L-30 54"/>
</g>`;

// The pointing hand for touch screens (changed 12 Dec 2026, replacing a single tall finger over a fist that could be misread as a rude
// gesture): a raised index finger with three curled fingers and a thumb, and a small tap arc above the fingertip, after Supreo's reference
// drawing. The arc is its click mark: it blinks in with each tap (no separate ticks), with the same chevrons as the mouse; the fingertip fills while "pressed". The hand is drawn in a 120 x 150 box and
// scaled to 0.7 so that it is about as tall as the mouse.
const FINGER = `
<g fill="none" stroke="${GREY}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
<g transform="translate(-12.7 -14.9) scale(0.7)" stroke-width="3.1">
<path d="M44 36A9 9 0 0 1 62 36V62A8 8 0 0 1 78 62V68A8 8 0 0 1 94 68V74A7 7 0 0 1 108 74V102C108 124 92 136 70 136C52 136 40 128 32 114L14 86A6 6 0 0 1 24 78L44 102Z"/>
<path d="M62 62V90M78 68V88M94 74V90"/>
<path data-p="fill" d="M44 36A9 9 0 0 1 62 36V52H44Z" fill="${GREY}" fill-opacity="0.45" stroke="none"/>
</g>
<path data-p="marks" stroke-width="${THICK}" d="M12.5 2.5Q24.4 -7.5 36.3 2.5"/>
<path data-p="chev" stroke-width="${THICK}" d="M22 -14L30 -22L38 -14M90 38L98 46L90 54M22 106L30 114L38 106M-30 38L-38 46L-30 54"/>
</g>`;

let current: { cancel: () => void } | null = null;

/** Stops the hint now (it fades out in a moment), for example when the month changes. */
export function cancelHint(): void {
	current?.cancel();
}

/** Plays the hint once (does nothing if one is already playing). */
export function playHint(): void {
	if (current || typeof window === 'undefined') return;
	const touch = matchMedia('(hover: none) and (pointer: coarse)').matches;
	const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
	const timers: number[] = [];
	const later = (ms: number, fn: () => void) => {
		timers.push(window.setTimeout(fn, ms));
	};
	let root: HTMLDivElement | null = null;

	const events: [string, EventListener][] = [
		['pointerdown', () => cleanup()],
		['keydown', () => cleanup()],
		['wheel', () => cleanup()],
		['touchstart', () => cleanup()],
	];
	const cleanup = (fast = true) => {
		timers.forEach((t) => clearTimeout(t));
		for (const [name, fn] of events) window.removeEventListener(name, fn, true);
		document.removeEventListener('visibilitychange', onHidden);
		if (root) {
			const r = root;
			r.style.transition = 'opacity ' + (fast ? 0.35 : FADE_OUT) + 's ease';
			r.style.opacity = '0';
			window.setTimeout(() => r.remove(), (fast ? 0.35 : FADE_OUT) * 1000 + 100);
			root = null;
		}
		current = null;
	};
	const onHidden = () => {
		if (document.hidden) cleanup();
	};
	for (const [name, fn] of events) window.addEventListener(name, fn, { capture: true, passive: true });
	document.addEventListener('visibilitychange', onHidden);
	current = { cancel: cleanup };

	const show = () => {
		if (!current) return;
		const d = document.createElement('div');
		d.setAttribute('aria-hidden', 'true');
		Object.assign(d.style, {
			position: 'fixed',
			inset: '0',
			zIndex: '4',
			display: 'flex',
			alignItems: 'center',
			justifyContent: 'center',
			pointerEvents: 'none',
			opacity: '0',
			transition: 'opacity ' + FADE_IN + 's ease',
		});
		const labelStyle = `font: 500 ${TEXT_SIZE}/1.2 var(--font-sans, system-ui, sans-serif); letter-spacing: 0.02em; min-height: 1.3em; transition: opacity 0.25s ease;`;
		d.innerHTML = `
<div style="display:flex;flex-direction:column;align-items:center;color:${GREY};text-shadow:0 0 8px rgba(0,0,0,0.9)">
<div data-p="label" style="${labelStyle}"></div>
<svg viewBox="-46 -32 152 160" width="${PICTURE_W}" height="${PICTURE_H}" style="display:block;overflow:visible;opacity:0.85">${touch ? FINGER : MOUSE}</svg>
<div data-p="dots" style="display:flex;gap:6px;height:5px;margin-top:2px">${('<span style="width:3.4px;height:3.4px;border-radius:50%;background:' + GREY + ';opacity:0;transition:opacity 0.15s ease"></span>').repeat(5)}</div>
<div data-p="line" style="margin-top:14px;opacity:0;transition:opacity 0.6s ease;font:400 ${TEXT_SIZE}/1.4 var(--font-sans, system-ui, sans-serif);text-align:center;padding-inline:1rem">${LINE}</div>
<div data-p="line2" style="margin-top:6px;opacity:0;transition:opacity 0.6s ease;color:var(--muted, #a1a49c);font:400 ${TEXT_SIZE}/1.4 var(--font-sans, system-ui, sans-serif);text-align:center;padding-inline:1rem">${touch ? LINE2_TOUCH : LINE2}</div>
</div>`;
		document.body.appendChild(d);
		root = d;
		if (touch) {
			// On a phone the page is tall and the controls sit low, so the block is lifted: centred between the site header and the theme name,
			// where it cannot cover either (12 Dec 2026, after the line overlapped the theme name).
			const block = d.firstElementChild as HTMLElement;
			const head = document.querySelector('header')?.getBoundingClientRect().bottom ?? 0;
			const nameTop = document.getElementById('zen-name')?.getBoundingClientRect().top ?? innerHeight / 2;
			const room = nameTop - head - block.offsetHeight;
			d.style.alignItems = 'flex-start';
			block.style.marginTop = Math.max(head + 4, head + room / 2) + 'px';
		}
		const q = <T extends Element>(sel: string) => d.querySelector(sel) as unknown as T;
		const label = q<HTMLElement>('[data-p="label"]');
		const fill = q<SVGElement>('[data-p="fill"]');
		const marks = q<SVGElement>('[data-p="marks"]');
		const chev = q<SVGElement>('[data-p="chev"]');
		const lineEl = q<HTMLElement>('[data-p="line"]');
		const line2El = q<HTMLElement>('[data-p="line2"]');
		const dots = [...d.querySelectorAll<HTMLElement>('[data-p="dots"] span')];
		for (const el of [fill, marks, chev]) el.style.transition = 'opacity 0.15s ease';
		for (const el of [fill, marks, chev]) el.style.opacity = '0';
		const on = (el: Element | HTMLElement | undefined, v: number) => {
			if (el) (el as HTMLElement).style.opacity = String(v);
		};
		const click = (at: number, hold: number) => {
			later(at, () => {
				on(fill, 1);
				on(marks, 1);
			});
			later(at + hold, () => {
				on(fill, 0);
				on(marks, 0);
			});
		};
		requestAnimationFrame(() => (d.style.opacity = '1'));
		if (still) {
			// reduced motion: the picture and the line, still, for a while
			on(lineEl, 1);
			on(line2El, 1);
			later(6000, () => cleanup(false));
			return;
		}
		// the label changes with a short cross-fade: it dims, changes and comes back
		const setLabel = (text: string) => {
			label.style.opacity = '0';
			later(LABEL_FADE, () => {
				label.textContent = text;
				label.style.opacity = text ? '1' : '0';
			});
		};
		later(T_ONE, () => setLabel('1×'));
		later(T_ONE + CLICK_AFTER, () => on(dots[0], 1));
		click(T_ONE + CLICK_AFTER, 300);
		later(T_FIVE, () => {
			setLabel('5×');
			dots.forEach((x) => on(x, 0));
		});
		for (let i = 0; i < 5; i++) {
			later(T_FIVE + CLICK_AFTER + i * 240, () => on(dots[i], 1));
			click(T_FIVE + CLICK_AFTER + i * 240, 130);
		}
		later(T_DRAG, () => {
			setLabel('drag');
			dots.forEach((x) => on(x, 0));
			on(fill, 1);
			on(chev, 1);
		});
		later(T_LINE, () => {
			setLabel('');
			on(fill, 0);
			on(chev, 0);
			on(lineEl, 1);
		});
		later(T_LINE + LINE2_DELAY, () => on(line2El, 1));
		later(T_END, () => cleanup(false));
	};

	const start = () => later(START_DELAY, show);
	if (document.readyState === 'complete') start();
	else window.addEventListener('load', start, { once: true });
}
