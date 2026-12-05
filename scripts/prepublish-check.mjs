// Lists everything that should be settled before the site is pushed to GitHub.
// Run it with:  npm run check:publish
// "Blocking" items stop a clean result. "Review" items are for Supreo to decide on.
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const content = join(root, 'src', 'content');

function walk(dir) {
	if (!existsSync(dir)) return [];
	return readdirSync(dir).flatMap((name) => {
		const p = join(dir, name);
		return statSync(p).isDirectory() ? walk(p) : [p];
	});
}

const files = walk(content).filter((f) => f.endsWith('.md'));
const blocking = [];
const review = [];
const rel = (f) => relative(root, f).replaceAll('\\', '/');

for (const f of files) {
	const text = readFileSync(f, 'utf8');
	const front = (text.match(/^---\n([\s\S]*?)\n---/) ?? [, ''])[1];
	const where = rel(f);
	const isDraft = /^draft:\s*true\s*$/m.test(front) || where.includes('/_drafts/');

	if (/^sample:\s*true\s*$/m.test(front)) blocking.push(`${where}: still marked as a sample update`);
	const todos = (text.match(/class="todo"/g) ?? []).length;
	if (todos && !isDraft) blocking.push(`${where}: ${todos} "To add" gap(s) still on the page`);
	if (todos && isDraft) review.push(`${where}: ${todos} "To add" gap(s) (draft, so not published)`);
	if (/^thirdPartyMedia:\s*true\s*$/m.test(front) && !/^mediaConfirmed:/m.test(front) && !isDraft)
		blocking.push(`${where}: shows images, lyrics or videos by other people and is not a draft`);
	if (isDraft) review.push(`${where}: draft, left out of the published site (move it out of _drafts to publish)`);
	if (isDraft && !where.includes('/_drafts/')) blocking.push(`${where}: draft flag set but the file is not in _drafts, so its images could be published`);
	if (where.includes('src/content/now/')) {
		const sm = front.match(/^summary:\s*(.*)$/m);
		if (sm) {
			const plain = sm[1].replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').trim();
			const words = plain.split(/\s+/).length;
			if (plain.length > 280 || words > 45) {
				const msg = `${where}: summary is ${plain.length} characters and ${words} words (limit 280 characters or 45 words); move the rest into the Read more text`;
				(isDraft ? review : blocking).push(msg);
			}
		}
	}
	if (where.includes('src/content/now/') && /^hidden:\s*true\s*$/m.test(front)) review.push(`${where}: hidden (hidden: true), so it is left off the published site`);
	if (/^maintenance:\s*true\s*$/m.test(front)) review.push(`${where}: on a short break (maintenance: true), so its page shows the sleeping face and no text`);
	if (/^video:/m.test(front)) review.push(`${where}: shows a YouTube video with its thumbnail kept on this site; confirm you are happy to publish the thumbnail`);
	if (/^covers:/m.test(front)) review.push(`${where}: shows book covers taken from the publishers' websites; confirm you are happy to publish them`);
	if (/^dateApproximate:\s*true\s*$/m.test(front)) review.push(`${where}: date is a guess, confirm it`);
	if (!isDraft && text.includes('<!--')) review.push(`${where}: contains an HTML note comment that would ship in the page source`);
}

review.push('alt text: read every alt text before the site goes public (run npm run check:alt for the full list; it flags the ones that need a second look)');

// Section switches in src/lib/site.ts
{
	const siteText = readFileSync(join(root, 'src', 'lib', 'site.ts'), 'utf8');
	if (/export const hideFromSearch = true;/.test(siteText)) review.push('src/lib/site.ts: hideFromSearch is true, so every page tells search engines not to list the site; set it to false at launch');
	for (const name of ['work', 'writing', 'about', 'zen']) {
		const m = siteText.match(new RegExp(name + String.raw`:\s*\{\s*show:\s*(true|false),\s*maintenance:\s*(true|false)`));
		if (!m) { review.push('src/lib/site.ts: could not read the switch for ' + name); continue; }
		if (m[1] === 'false') review.push('src/lib/site.ts: the ' + name + ' tab is hidden from the menu (pages stay online for direct links)');
		if (m[2] === 'true') review.push('src/lib/site.ts: ' + name + ' is on a short break, so its pages show the sleeping face and no content');
	}
}
// The preview pages (layout mock-ups, the fireworks lab) may stay on this computer for comparing, but must never be published:
// that is fine only while they are listed in .gitignore (so they are never pushed); otherwise they block.
{
	const ignoreText = existsSync(join(root, '.gitignore')) ? readFileSync(join(root, '.gitignore'), 'utf8') : '';
	const ignored = (p) => ignoreText.split(/\r?\n/).some((l) => l.trim() === p);
	for (const [p, what] of [
		['src/pages/preview/', 'preview pages (layout mock-ups with Lorem ipsum, the fireworks lab)'],
		['src/lib/lorem.ts', 'placeholder text file used by the preview pages'],
	]) {
		if (!existsSync(join(root, ...p.replace(/\/$/, '').split('/')))) continue;
		if (ignored(p)) review.push(p + ': ' + what + ' exist on this computer only; they are in .gitignore, so they are never pushed or published');
		else blocking.push(p + ': ' + what + ' must never be published; add the line "' + p + '" to .gitignore (or delete it)');
	}
}

const show = (title, list) => {
	console.log(`\n${title} (${list.length})`);
	list.forEach((l) => console.log(`  - ${l}`));
	if (!list.length) console.log('  none');
};

show('BLOCKING: fix before publishing', blocking);
show('REVIEW: decide before publishing', review);
console.log(blocking.length ? '\nNot ready to publish.' : '\nNo blocking items.');
process.exit(blocking.length ? 1 : 0);
