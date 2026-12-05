# Waitlist test for X and Instagram saves

Date: November 30, 2026. Status: approved by the owner in conversation; ships inside 0.2.0.

## Intent

People who tried ReFound said most of what they save lives in Instagram and X, not Chrome. Bringing those saves back could be a paid feature, but building it is costly (X charges per item read through its API; Instagram has no API and needs page reading that breaks when the site changes). Before building, test whether people want it enough to pay.

## Goals

- Reach current ReFound users and people who don't use ReFound yet.
- Collect sign-ups in a Google Form that writes to a Google Sheet, with a hidden "source" answer filled from the link (`extension`, `site`, `x`, `linkedin`).
- Judge after 4 weeks: build if 25+ sign-ups and at least 5 would pre-pay. Start with X via its official API if it passes.

## Non-goals and anti-goals

- No payments, prices or "upgrade" language anywhere in the extension. It must read as a quiet preview, not a sales pitch.
- The extension sends nothing anywhere. The form is a separate Google page opened in a new tab.
- No repeated prompts: the new-tab line shows until clicked or closed, then never again.

## Approaches considered

| Approach | Trade-off | Decision |
|---|---|---|
| Build the integration first | Weeks of fragile work before knowing anyone pays | Rejected |
| Waitlist with Google Form + Sheet | Free, 15 minutes to set up, no server | **Chosen** |
| Waitlist with a branded form service on the site | Looks more branded, adds a step | Not chosen |

## Design

- `src/shared/links.ts` holds the form URL, its source-field ID and the Chrome Web Store link. While the form URL is empty, every waitlist element stays hidden, so nothing broken can ship.
- **Settings → Daily picks:** a card at the bottom: "Coming soon · Your X and Instagram saves", one sentence, and "Join the early list ↗".
- **New tab:** one line under the picks, in the same glass style as the weekly line: "Coming soon: your X and Instagram saves, here too. Join the early list · ×". Hidden while the weekly line shows, so the page never stacks two notes. Clicking or closing sets `waitlistSeen` in settings, so it never returns, in any tab.
- **Public home page** at `rahulpaswan461.github.io/ReFound/` (replacing the redirect): hero with screenshot and "Add to Chrome — free", three short feature blocks, a "Coming next" panel with "Join the early list", footer with Privacy. Same fonts, gold accent and glass look as ReFound. Its form link uses `source=site`; the owner shares the page link on X and LinkedIn.
- **Privacy policy:** one paragraph: the early list is a separate Google Form; ReFound itself doesn't collect it; emails are used only to contact people about this feature.
- `docs/waitlist-form.md`: exact form questions and how to make the pre-filled source link.

## Builder's calls

- The Settings card sits in the Daily picks tab, at the bottom.
- The new-tab line appears only after setup is finished and never on the welcome screen.
