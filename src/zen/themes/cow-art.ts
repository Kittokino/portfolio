// The abducted cow that drifts through the Geminids' sky when the flying saucers are on (27 Nov 2026).
//
// The drawing is Supreo's own SVG (source-material/Images/cute-cow-v3.svg, made with ChatGPT), with every shape exactly as he drew it.
// The only change is that the outline colour, which in the file is `currentColor` (a colour inherited from the page that a picture
// drawn on a canvas does not have), is a dark charcoal here. It is drawn once into a small picture (twice: in colour, and in grey for
// when colour is off) and that picture is stamped onto the sky, turned.

const INK = '#2a2630';
const SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="152" height="128" viewBox="0 0 152 128" fill="none" stroke="${INK}" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round">
<path d="M34 59c7-8 19-12 34-12h28c16 0 27 7 29 18l-2 20c-1 8-9 13-19 13H48c-12 0-20-7-20-18V69c0-4 2-8 6-10Z" fill="#fff"/>
<path d="M75 49c10-2 19 1 23 7 2 4 1 9-3 12-5 3-13 1-17-3-3-4-4-10-3-16Z" fill="${INK}" stroke="none"/>
<path d="M103 78c7-4 15-2 19 3l-1 5c-1 7-8 11-16 11-4-5-5-13-2-19Z" fill="${INK}" stroke="none"/>
<path d="M126 64c5 1 8-1 10-5 2-4 1-8-2-11"/>
<path d="M134 48c-5 0-8 3-8 7 0 4 2 7 6 8 4-2 7-5 7-9 0-3-2-5-5-6Z" fill="${INK}" stroke="none"/>
<path d="M43 91v20c0 3 2 5 5 5h5V94" fill="#fff"/>
<path d="M101 94v17c0 3 2 5 5 5h5V91" fill="#fff"/>
<path d="M116 92v19c0 3 2 5 5 5h4V88" fill="#fff"/>
<path d="M43 108h10M101 108h10M116 108h9"/>
<path d="M60 91c0-5 4-8 9-8h13c5 0 9 3 9 8v8H60v-8Z" fill="#f3b7bd" stroke="${INK}"/>
<path d="M66 99v6m9-6v7m9-7v6" stroke-width="2.8"/>
<path d="M30 28c-9-8-18-7-21-2 2 8 10 12 20 10" fill="#fff"/>
<path d="M69 28c9-8 18-7 21-2-2 8-10 12-20 10" fill="#fff"/>
<path d="M15 27c4-1 8 1 11 5M85 27c-4-1-8 1-11 5" stroke-width="2.2"/>
<path d="M35 19c-2-8 0-13 5-15 4 5 4 10 1 15M62 19c2-8 0-13-5-15-4 5-4 10-1 15" fill="#f2d7a5"/>
<path d="M24 39c0-13 10-22 23-22s23 9 23 22v10c0 15-10 25-23 25S24 64 24 49V39Z" fill="#fff"/>
<path d="M47 20c3-1 7 1 9 3 1 2 1 4-1 6-2 1-5 0-7-2-2-2-2-5-1-7Z" fill="${INK}" stroke="none"/>
<path d="M32 40c3 4 7 4 10 0M53 40c3 4 7 4 10 0" stroke-width="3.2"/>
<path d="M32 55c0-6 6-10 15-10s15 4 15 10-6 11-15 11-15-5-15-11Z" fill="#f5c9c9"/>
<path d="M40 54h.1M54 54h.1" stroke-width="4.2"/>
</svg>`;

const W = 304;
const H = 256;
let img: HTMLImageElement | null = null;
let colour: HTMLCanvasElement | null = null;
let greyTex: HTMLCanvasElement | null = null;

const load = () => {
	if (img) return;
	img = new Image();
	img.onload = () => {
		const c = document.createElement('canvas');
		c.width = W;
		c.height = H;
		c.getContext('2d')!.drawImage(img!, 0, 0, W, H);
		colour = c;
		// the grey one, for when colour is off
		const g = document.createElement('canvas');
		g.width = W;
		g.height = H;
		const gx = g.getContext('2d')!;
		gx.drawImage(c, 0, 0);
		const d = gx.getImageData(0, 0, W, H);
		for (let i = 0; i < d.data.length; i += 4) {
			const y = 0.3 * d.data[i] + 0.59 * d.data[i + 1] + 0.11 * d.data[i + 2];
			d.data[i] = d.data[i + 1] = d.data[i + 2] = y;
		}
		gx.putImageData(d, 0, 0);
		greyTex = g;
	};
	img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(SVG);
};

/** Draws the cow with half its width as 1, centred on the origin (nothing until its picture has loaded, which takes a moment). */
export function drawCow(ctx: CanvasRenderingContext2D, colourful: boolean): void {
	load();
	const tex = colourful ? colour : greyTex;
	if (!tex) return;
	// a faint light behind it, so the white body does not vanish into the sky's glow
	const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1.7);
	g.addColorStop(0, 'rgba(255, 255, 255, 0.1)');
	g.addColorStop(1, 'rgba(255, 255, 255, 0)');
	ctx.fillStyle = g;
	ctx.beginPath();
	ctx.arc(0, 0, 1.7, 0, Math.PI * 2);
	ctx.fill();
	ctx.drawImage(tex, -1, -H / W, 2, (2 * H) / W);
}
