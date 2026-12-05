// One place for the details that appear on more than one page.
// Change a value here and every page updates.
export const site = {
	name: 'Supreo Mukhopadhyay',
	// A tagged address: mail still reaches the main inbox, and a Gmail filter
	// can label or delete anything sent to this tag.
	email: 'supreo+site@gmail.com',
	linkedin: 'https://www.linkedin.com/in/supreo',
	instagram: 'https://www.instagram.com/kittokino/',
};

// Switches for the sections of the site (Work, Writing, About and Zen). Change a value, save, and the site rebuilds.
//
//   show:        true  = the tab appears in the top menu.
//                false = the tab is hidden and the menu closes up. The pages are still
//                        online for anyone who has a direct link.
//   maintenance: true  = every page in the section shows the "short break" panel
//                        (the sleeping face) instead of its content.
//                false = the page shows normally.
//
// To close a section completely: show false and maintenance true.
// See "Turning sections off and on" in CONTENT-GUIDE.md.
export const sections = {
	work: { show: true, maintenance: false },
	writing: { show: true, maintenance: false },
	about: { show: true, maintenance: false },
	zen: { show: true, maintenance: false },
};

// The header stays with you down the page: it slides away as you scroll down and returns as soon as you scroll up.
// true = on, false = off (the header then scrolls away with the page, as before). Nothing else depends on it.
export const stickyHeader = true;

// Keep the whole site out of search engines (adds <meta name="robots" content="noindex"> to every page). true while Supreo is testing
// the live site; set it to false at launch so Google can list it. It does not hide the pages from anyone who has the link.
export const hideFromSearch = true;

// Visitor counts with GoatCounter (https://www.goatcounter.com): no cookies, no personal profile. Put the site code here
// (kittokino means kittokino.goatcounter.com). Leave it as an empty string to switch counting off. If this is changed or
// switched off, update the page "Cookies and privacy" too (src/pages/privacy/index.astro).
export const goatcounter = 'kittokino';
