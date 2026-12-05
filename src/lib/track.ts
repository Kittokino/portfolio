// Sends a named count to GoatCounter (an "event"), for example track('face-click'). It does nothing when the counter is not
// loaded (switched off in lib/site.ts, blocked by the visitor, or opened locally, where GoatCounter ignores the count).
// Events are anonymous counts, the same kind as page views. Keep the names short and lower case.
export function track(name: string, title?: string): void {
	try {
		const gc = (window as unknown as { goatcounter?: { count?: (v: { path: string; title?: string; event: boolean }) => void } }).goatcounter;
		gc?.count?.({ path: name, title: title ?? name, event: true });
	} catch {
		/* a blocked or missing counter must never break the page */
	}
}
