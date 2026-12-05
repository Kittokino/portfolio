// @ts-check
import { defineConfig } from 'astro/config';

// GitHub Pages project site. When a custom domain is added, set `site` to
// that domain and remove `base`.
export default defineConfig({
	site: 'https://kittokino.github.io',
	base: '/portfolio',
	trailingSlash: 'always',
});
