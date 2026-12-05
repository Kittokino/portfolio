# How to add and change content

This guide is for the site's owner, or anyone helping them, without any special tools. Everything here can be done in a web browser on github.com. The site is rebuilt and republished automatically a minute or two after each change is saved.

> **Public repository.** Everything in this repository, including drafts, can be read by anyone on github.com. Drafts are kept off the website, not out of sight. Never put anything private in them.

## 1. Where things live

| What | Where |
|---|---|
| "What I'm up to" posts | `src/content/now/` (one `.md` file each) |
| Unpublished drafts of those posts | `src/content/now/_drafts/` |
| Photos, covers and video thumbnails for posts | `src/content/now/images/` |
| Project pages (Work) | `src/content/work/` |
| Essays (Writing) | `src/content/writing/` (drafts in `_drafts/`) |
| A copy-and-paste post template | `docs/update-template.md` |

## 2. Add a post

1. On github.com open the repository, then go to `src` → `content` → `now`.
2. Choose **Add file → Create new file**.
3. In the name box type a file name such as `2026-12-01-short-topic.md` (date first, lowercase, no spaces).
4. Paste in the template from `docs/update-template.md`, delete the lines you do not need, and fill in your text.
5. Choose **Commit changes** and save directly to the main branch.
6. Open the **Actions** tab. A green tick means the site is updated. A red cross means something in the post is wrong; the previous site stays up, and the log says which line to fix.

To change a post, open its file, choose the pencil icon, edit and commit. To undo a change, open the file's **History** and revert it.

## 3. Drafts

- **Write a draft:** do the same as above but type `_drafts/` before the file name, for example `_drafts/2026-12-01-short-topic.md`. A draft is never published.
- **Publish a draft:** open it, choose the pencil, change the file name box from `_drafts/name.md` to just `name.md` (delete `_drafts/`), change image paths from `../images/` to `./images/`, and commit.
- **See a draft first:** on a computer with the site running locally, drafts show up in the preview marked "draft, local preview only".

## 4. Photos

1. **Prepare each photo before uploading.** Make it about 2400 pixels wide and remove the camera and location information. Squoosh (squoosh.app, free, in the browser) does both when you re-save the photo as JPEG. In Windows you can also right-click the photo, choose Properties, Details, then "Remove Properties and Personal Information".
2. **Upload:** open `src/content/now/images/`, choose **Add file → Upload files**, drag the photo in and commit.
3. **Use it in the post** with `image:` (one photo) or `photos:` (several in a row). Every photo needs its own `alt` text.
4. **`alt`** is a plain description for people who cannot see the photo. **`title`** is a short caption shown on hover and under the enlarged photo.
5. **`focus`** decides what stays visible in the small 3:2 thumbnail. It is two percentages, `x% y%`: how far across the photo (0% left edge, 100% right edge) and how far down (0% top, 100% bottom) the main subject sits. For example `70% 55%` means a subject towards the right, a little below the middle. Leave it out to use the centre. The enlarged photo is never cropped.

## 5. Book covers and videos

- **Book covers:** use the flat front cover from the publisher's own website, or from its distributor. Never a 3D render. Each cover links to the book's page on the publisher's site. `heightIn` is the printed height in inches from the publisher's listing, so the books show in true proportion.
- **YouTube videos:** open `https://i.ytimg.com/vi/VIDEOID/hqdefault.jpg` (replace `VIDEOID`), save the image, and crop 45 pixels off the top and bottom so it is 480 × 270. Upload it as a photo and point `video.image` at it. The thumbnail is stored on this site so that nothing is requested from YouTube until a reader presses play.

## 6. Writing rules

- First person where it is personal. Plain, concise and courteous, in words that readers whose first language is not English can follow.
- **Keep a post short.** The summary (the text shown before "Read more") stays within 45 words or 280 characters, whichever comes first. Anything longer goes into the "Read more" text under the second `---` line. The first sentence should make sense on its own. `npm run check:publish` flags any post over the limit.
- **No em dashes.** Do not call anyone "former". No phone numbers on public pages.
- Every image needs `alt` text. Every video needs a `title`.
- **Links:** only link a person, place or thing that matters, and only at its first mention in that text. A link in the headline sentence is not repeated in "Read more". Use Wikipedia for people, places and events. For a product, use the manufacturer's page: the US site first, then India, then the brand's home country in English. Never a retailer.
- Links to other websites open in a new tab by themselves.
- If you are missing a fact, leave a gap on purpose with `<p class="todo"><strong>To add:</strong> what is missing.</p>`. A post with a gap should not be published.

## 7. Privacy

The page at `/privacy/` says the site has no analytics, sets no cookies of its own and stores only the light or dark theme choice. **If you ever add analytics, comments, a new embed or any service that loads from another website, update `src/pages/privacy/index.astro` first.**

## 8. Checking before you publish

On a computer with Node installed, run `npm install` once and then `npm run check:publish`. It lists sample posts, gaps, drafts and third-party images that still need a decision. On GitHub the **Actions** tab shows whether the latest change built.

## 9. If something goes wrong

- A red cross in **Actions** means the change did not build. The live site is untouched. Open the failed run, read the line it names and fix that file.
- To go back, open the file's **History** on GitHub and revert the last commit.

## 10. Project pages (Work)

A project is one file in `src/content/work/`. The page layout comes from the front matter at the top of the file and the Markdown below it. Fields you can use (all except the first four are optional):

```yaml
title: Embedded AI with SLDS 2
line: One sentence shown under the title.
meta: Salesforce                        # the small grey line above the title: only the company, or "Design exploration"
order: 2                                # position in the menu and on the Work page (1 is first)
facts:                                  # the row of facts; use any of these
  role: Design lead
  team: One designer, two product managers
  when: Q4 2025 to Jan 2026
  status: Live
hero:                                   # the main picture under the facts
  image: ./images/my-hero.png           # the file goes in src/content/work/images/
  alt: A plain description of the picture.
  caption: One line under the picture.
  arrowX: 77.6                          # optional: where the pointer arrow's tip lands,
  arrowY: 57                            # in percent across and down the picture
callout: One large sentence under the picture.
demo:                                   # the interactive demo (it is a link, never embedded)
  url: https://kittokino.github.io/my-demo/
  title: My project, interactive demo
  note: One or two sentences shown under the link in the Try it section.
  showUnderHero: false                  # optional: leave the demo link out from under the picture
  intro: One line above the list.       # optional: Try it then shows a list instead of one link
  items:                                # optional list of things to open
    - label: Deck
      url: https://example.com/deck/
      text: One plain line about it.
```
- **Hero extras (optional):** `link` (a url and label shown under the picture instead of the demo link) and `aside` (a meta line, a quote and a note shown as real text beside a picture that has no words in it).
- **Click to enlarge** works on every figure in the body by itself. **Stat tiles:** `<div class="stats">` with `<div><p class="stat-num">68%</p><p class="stat-label">Label</p></div>` per figure.

- **The demo** shows twice: as an "Interactive demo:" line under the facts and as a large link in a "Try it" section near the end. Both open in a new tab. Say in `note` that it is fictional, who made it, and that it is hosted on GitHub.
- **The pointer arrow** is one small arrow that points at the thing the page is about. Set `arrowX` and `arrowY` to where its tip should land; the tip sits just inside the left edge of what it points at. No arrow without both numbers. It hides on phones.
- **The body** is Markdown. Use `##` headings for sections. For two short titled columns, write the HTML shown below inside the Markdown (no blank lines inside the block):

```html
<div class="decisions">
<div><h3>A short title</h3><p>One or two sentences.</p></div>
<div><h3>Another title</h3><p>One or two sentences.</p></div>
</div>
```

- **Images in the body** are not wired in yet. Mark where one belongs with `<p class="todo"><strong>To add:</strong> what the image is.</p>`; when real images exist we will add them with the layouts `pair` (two side by side), `beside` (one small image beside the text) and `beside-flip` (the same, mirrored). Do not publish while a "To add" note remains.
- **Project images must be cleared for public view.** Anonymise anything that belongs to an employer (names, logos, real data).

## 11. Turning sections off and on

The top menu has four switchable sections: **Work**, **Writing**, **About** and **Zen**. Home is always on. The switches live in one place, `src/lib/site.ts`, at the bottom of the file:

```ts
export const sections = {
	work: { show: true, maintenance: false },
	writing: { show: true, maintenance: false },
	about: { show: true, maintenance: false },
	zen: { show: true, maintenance: false },
};
```

Each section has two independent switches:

| Switch | `true` | `false` |
|---|---|---|
| `show` | The tab appears in the top menu. | The tab is hidden and the rest of the menu closes up. The pages stay online for anyone with a direct link. |
| `maintenance` | Every page in the section shows the "This page is taking a short break. It will be back soon." panel with the sleeping face, instead of its content. | The pages show normally. |

**Common cases** (replace `work` with the section you mean):

- **Hide the tab, keep the pages as they are:** `work: { show: false, maintenance: false }`
- **Close a section completely (hidden tab and the sleeping face on every page in it):** `work: { show: false, maintenance: true }`
- **Keep the tab but show the sleeping face while you edit:** `work: { show: true, maintenance: true }`
- **Back to normal:** `work: { show: true, maintenance: false }`

**On github.com:** open `src` → `lib` → `site.ts`, choose the pencil icon, change `true` or `false` in the line you need, and choose **Commit changes**. The site updates a minute or two later (check the **Actions** tab for a green tick). To undo, change it back, or revert the commit in the file's **History**.

**On your computer:** edit the same file and save. The local preview updates by itself.

**One essay on a short break:** in the essay's settings (the lines at the top of its file in `src/content/writing/`) add `maintenance: true`. That essay's page then shows the sleeping-face panel instead of its text, and the Writing list keeps its title and summary with a small grey SNOOZED pill after the title. Delete the line (or set it to `false`) to bring the essay back. Other essays are not affected.

**A NEW pill on an essay:** add `new: 2026-11-19` (the date it went live) to the essay's settings. A mustard NEW pill shows after its title in the Writing list for 7 days from that date, then goes by itself.

**Good to know**
- The short-break panel leaves the header visible, so visitors can still go to Home or another tab. The panel's page content is not rendered at all.
- While a section is on a short break, its pages ask search engines not to index them. Search results can take days to catch up either way, in both directions.
- The page content is still in the repository, which is public. This is a closed sign, not a lock. Never rely on it for anything private.
- `npm run check:publish` lists any switch that is not in its normal state, so you do not publish a half-closed site by accident.

**More options for "What I'm up to" posts (added 28 Nov 2026):** `hidden: true` takes a post off the published site (it still shows in your preview, marked). `update:` with a `date:` and `text:` adds a dated update under the summary (links work as in the summary). A cover picture can have a `title:` (the text shown when the mouse rests on it), and `coversCredit: ''` shows no credit line.
