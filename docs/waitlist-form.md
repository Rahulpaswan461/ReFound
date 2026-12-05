# Setting up the early list (Google Form)

Takes about 15 minutes. Everything below happens in your Google account.

## 1. Create the form

Go to https://forms.google.com, start a blank form and set:

- **Title:** ReFound: early list for X and Instagram saves
- **Description:** ReFound may soon bring back the posts you save on X and Instagram, the same quiet way it brings back your bookmarks. Join to hear first and help shape it. We'll only email you about this.

Settings → Responses: turn **off** "Collect email addresses" (question 1 asks for it), and turn **off** "Limit to 1 response" so people don't need to sign in to Google.

## 2. Questions, in this order

| # | Question | Type | Required | Options |
|---|---|---|---|---|
| 1 | Your email | Short answer (validation: email) | Yes | — |
| 2 | Where do you save the most? | Checkboxes | Yes | X · Instagram · LinkedIn · YouTube · Other |
| 3 | Roughly how many saves do you have there? | Multiple choice | Yes | Under 50 · 50–200 · 200–1,000 · More than 1,000 |
| 4 | What do you mostly save? | Checkboxes | No | Articles and threads · Tips and how-tos · Videos · Recipes · Travel and places · Products · Other |
| 5 | If it worked well, what would feel fair per month? | Multiple choice | Yes | I'd only use it if free · About $2 · About $4 · About $6 or more · Not sure yet |
| 6 | Would you pay a small amount up front for early access? | Multiple choice | Yes | Yes · Maybe · No |
| 7 | Do you use ReFound today? | Multiple choice | Yes | Yes · Not yet |
| 8 | Source | Short answer | No | — (filled in by the link; see step 4) |

Put question 8 in its own last section titled "Thanks!" so people rarely notice it. Description for that section: "Nothing to fill in here, just press Submit."

## 3. Connect a Google Sheet

Responses tab → **Link to Sheets** → Create a new spreadsheet. Every sign-up becomes a row, with a timestamp.

## 4. Make the pre-filled link

1. Click the **⋮** menu (top right) → **Get pre-filled link**.
2. Type `extension` into question 8 (Source) only, and click **Get link** → **Copy link**.
3. The link looks like:
   `https://docs.google.com/forms/d/e/1FAIpQL.../viewform?usp=pp_url&entry.123456789=extension`
4. From it, send me two things (or paste them in yourself):
   - **Form address:** everything before `?`, ending in `/viewform`.
   - **Source field:** the `entry.<number>` part.

They go in two places, with the same values:

- `src/shared/links.ts`: `WAITLIST_FORM` and `WAITLIST_SOURCE_FIELD`, plus `STORE_URL` (your Chrome Web Store page).
- `site/index.html`: the three matching lines at the bottom of the page.

Until they're filled in, every early-list prompt stays hidden, so nothing broken can ship.

## 5. Links to share

- Home page for X: `https://rahulpaswan461.github.io/ReFound/?ref=x`
- Home page for LinkedIn: `https://rahulpaswan461.github.io/ReFound/?ref=linkedin`
- Anyone opening the page directly is tagged `site`, and people coming from inside ReFound are tagged `extension`.

## 6. Reading the results after 4 weeks

In the Sheet: count rows (goal: 25+), count "Yes" in question 6 (goal: 5+), and filter question 2 to see whether X or Instagram leads. Filter by Source to see which audience cares most.
