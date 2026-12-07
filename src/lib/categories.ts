// The categories for the filter on the Home page ("What I'm up to"). Each post carries one, in its settings: category: Travel
// Start small; add one when a real group of posts needs it, up to 10 at most. Sundries is the catch-all for one-offs and thin groups:
// it is always listed last, whatever its count. A category with no posts is not shown. To rename or add one, change it here AND in the
// posts' settings (the build stops with a clear message if a post names a category that is not in this list).
export const CATEGORIES = ['Travel', 'Culture', 'Hobbies', 'Design', 'Sundries'] as const;
export type Category = (typeof CATEGORIES)[number];
export const CATCH_ALL: Category = 'Sundries';
