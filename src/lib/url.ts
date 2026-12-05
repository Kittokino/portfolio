// Builds a link that works under the /portfolio base path and after it is removed.
const base = import.meta.env.BASE_URL.replace(/\/$/, '');

export function url(path: string): string {
	return `${base}${path.startsWith('/') ? path : `/${path}`}`;
}

export function formatMonth(date: Date): string {
	return date.toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

// "Aug 2015": three-letter month and year, for the Writing list.
export function formatMonthShort(date: Date): string {
	return date.toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' }).replace('Sept', 'Sep');
}

export function formatDate(date: Date): string {
	return date.toLocaleDateString('en-GB', {
		day: '2-digit',
		month: 'short',
		year: 'numeric',
		timeZone: 'UTC',
	}).replace('Sept', 'Sep'); // three-letter months only, so every date is the same width
}

// The line of dates and topic under an essay's title and in the Writing list.
// A revised essay shows both dates, like a reissued book: "First published 27 Aug 2015 · Revised 03 Dec 2026".
// The topic is optional and is left out when there is none.
// With `short` (the Writing list) the dates are month and year only: "Aug 2015 · Humour". The revised date is left out of the list.
export function essayMeta(
	d: { date: Date; dateApproximate?: boolean; revised?: Date; topic?: string },
	short = false,
): string {
	if (short) {
		const parts = [formatMonthShort(d.date)];
		if (d.topic) parts.push(d.topic);
		return parts.join(' · ');
	}
	const first = d.dateApproximate ? formatMonth(d.date) : formatDate(d.date);
	const parts = d.revised ? [`First published ${first}`, `Revised ${formatDate(d.revised)}`] : [first];
	if (d.topic) parts.push(d.topic);
	return parts.join(' · ');
}
