// The teaser for a month whose theme is still being made: a plain black window (the page shows its message over it).
// When Supreo's animation for the teaser arrives, draw it here.
import type { Theme } from '../engine';

export function teaser(): Theme {
	let ctx: CanvasRenderingContext2D | null = null;
	let w = 0;
	let h = 0;
	return {
		name: 'Teaser',
		reset(c, width, height) {
			ctx = c;
			w = width;
			h = height;
			ctx.fillStyle = '#000';
			ctx.fillRect(0, 0, w, h);
		},
		draw() {
			// nothing to draw yet
		},
	};
}
