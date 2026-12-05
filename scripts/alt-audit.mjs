// Lists every alt text on the site so each one can be read and judged before the site goes public.
// Run it with:  npm run check:alt
// It reads the content files (front matter and Markdown images) and the page and component files (alt="..."),
// prints them grouped by file, and flags the ones that usually need a second look.
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const rel = (f) => relative(root, f).replaceAll('\\', '/');

function walk(dir) {
	if (!existsSync(dir)) return [];
	return readdirSync(dir).flatMap((name) => {
		const p = join(dir, name);
		return statSync(p).isDirectory() ? walk(p) : [p];
	});
}

const found = [];
const add = (file, kind, text) => found.push({ file: rel(file), kind, text: text.trim() });

for (const f of walk(join(root, 'src', 'content')).filter((x) => x.endsWith('.md'))) {
	const text = readFileSync(f, 'utf8');
	const front = (text.match(/^---\n([\s\S]*?)\n---/) ?? [, ''])[1];
	const body = text.slice(front.length + 8);
	// front matter: imageAlt, alt (photos, covers, hero)
	for (const m of front.matchAll(/^\s*(?:-\s*)?(imageAlt|alt):\s*(.+)$/gm)) add(f, m[1], m[2].replace(/^["']|["']$/g, ''));
	// Markdown images in the body
	for (const m of body.matchAll(/!\[([^\]]*)\]\(/g)) add(f, 'image', m[1]);
	// HTML images in the body
	for (const m of body.matchAll(/<img[^>]*\balt="([^"]*)"/g)) add(f, 'img', m[1]);
}
for (const f of [...walk(join(root, 'src', 'pages')), ...walk(join(root, 'src', 'components'))].filter((x) => x.endsWith('.astro'))) {
	const text = readFileSync(f, 'utf8');
	for (const m of text.matchAll(/\balt=(?:"([^"]*)"|\{([^}]*)\})/g)) add(f, 'alt', m[1] ?? `{${m[2]}}`);
}

const flags = (t) => {
	const out = [];
	if (t === '') out.push('empty (fine only for decorative images)');
	if (t.length > 220) out.push('long, over 220 characters');
	if (/^(image|picture|photo|graphic) of\b/i.test(t)) out.push('starts with "image of", which screen readers already announce');
	if (/\.(png|jpe?g|webp|gif|svg)\b/i.test(t)) out.push('looks like a file name');
	if (/lorem ipsum|TODO|to add:|stand-in/i.test(t)) out.push('placeholder text');
	if (/—/.test(t)) out.push('has an em dash');
	return out;
};

let lastFile = '';
let flagged = 0;
for (const a of found.sort((x, y) => x.file.localeCompare(y.file))) {
	if (a.file !== lastFile) {
		console.log(`\n${a.file}`);
		lastFile = a.file;
	}
	const fl = flags(a.text);
	if (fl.length) flagged++;
	console.log(`  [${a.kind}] ${a.text || '(empty)'}${fl.length ? '\n      CHECK: ' + fl.join('; ') : ''}`);
}
console.log(`\n${found.length} alt texts found, ${flagged} flagged. Read every one: it should say what the picture shows, in plain words, to someone who cannot see it.`);
