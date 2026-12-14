# Consent-based GA4 on fourfrogs.family

**NOT ACTIVE.** Founder handoff, 8 Dec 2026, 11:18 am PT: no production collection until every activation gate is met.
`ACTIVE = false` in ff-analytics.js keeps the bar, the switch, the footer link and gtag.js off even if this code is merged,
and the privacy page then shows only "Google Analytics is not currently enabled". Flip it only in the activation PR,
after the founder's go. Gates: Technical Readiness Register rows TR-ANL-01 to TR-ANL-11.

GA4 property `G-NY44GRYRX8`, installed directly with gtag.js. Tag Manager (`GTM-TG6KJ99S`) is **not** used; leave it empty.

Specification sources (engineering-handbook `inbox/to-claude/`, 13 Dec 2026): Marketing G7
`...-from-marketing-g7-to-cto-analytics-events-reply.md`; Product & Experience's four dispositions in
`...-from-coo-inline-product-review-to-cto-analytics-events-reply.md`; Counsel G4 wording
`...-from-secret-counsel-outgoing-g4-to-cto-analytics-privacy-consent-reply.md`.

## Files
- `/ff-analytics.js`: consent bar, exact page list, sending, events. Brand site only; never copied to archive repos.
- `tools/analytics/install.py`: adds the tag to exactly the listed pages (reads the lists from the JS); `check` fails if a
  listed page is missing or an unlisted page loads it. The FAQ and Silly Gilly builders call it.
- `/privacy/#analytics`: notice and on/off switch. The footer gets "Analytics choices" from ff-analytics.js, so
  `ff-footer.js` stays byte-identical across all four sites.

## Pages (exact list, no patterns)
`/`, `/your-family/`, `/our-philosophy/`, `/privacy/`, `/migrations/`, `/silly-gilly/`, `/faq/`, the 46 reviewed migration
close-ups, 16 help topics and 93 help questions (G7 list; `who-started-four-frogs-family` no longer exists). A new page is
measured only after review and adding it to the list. Every help page is sent as `/faq/` with title "Help".
Excluded: `/faq/ask/`, every archive (including fictional ones), memoirs, `/hello/`, sign-in, invitations, admin,
resources, trial and unpublished pages.

## What is sent
- page_view: fixed page address and fixed title from the list; referrer only as a listed page of this site or a host on
  the reviewed `REFERRERS` list (empty); campaign tags only with values on the reviewed `CAMPAIGN` list (empty).
- Event names, parameter names and values are fixed lists; anything else drops the whole event.

| Event | Params | When |
|---|---|---|
| cta_click | cta_id: home-waitlist, home-migrations, philosophy-waitlist, privacy-waitlist, waitlist-link | a reviewed CTA |
| outbound_click | link_domain from the reviewed `OUTBOUND` list (empty; no such links today) | a reviewed external link |
| email_click | none | a mailto link, not on privacy or help pages |
| waitlist_form_start | none | first typed or pasted input after consent |
| waitlist_submit_attempt | none | each deliberate Join press (not automatic retries) |
| waitlist_signup | none | **off (`SIGNUP_READY = false`)** until QA confirms ok = saved; never for a filled bot trap; only if consent held from the press to the answer |
| waitlist_error | error_category: invalid_email, busy, timeout, network, response, error | final failed answer, same consent rule |
| demo_start | demo_id: migration_globe, migration_closeup, silly_gilly | once per page, first deliberate pick (globe list or Surprise me; close-up list, Surprise me, Replay, Previous/Next; Silly Gilly stage objects, not the Wheel) |
| institutional_interest | action: organizations_topic_open, institutional_question_open | link to the organizations topic or its four questions |
| site_error | error_category: script, promise, resource_img, resource_script, resource_link | max 3 per page |

Not sent: demo_complete (omitted), institutional_contact_click, language_selected, country_selected and
preference_clear (reserved while the language picker is hidden).

## Consent
- gtag.js is not requested before Allow. Consent defaults are all denied; only `analytics_storage` is granted.
- A stored choice counts only if well formed, dated today or earlier and under 12 months old. A grant also needs a
  browser that can still save a choice, so a later "No thanks" always sticks; otherwise nothing is sent.
- "No thanks" is read back after saving. If it didn't stick, the grant is removed, the tab keeps a session-storage
  "denied", the page stays off and Counsel's "couldn't save" wording is shown. A failed Allow sends nothing.
- Withdrawal sets `ga-disable` and deletes `_ga` cookies; no consent message is sent to Google. Allow again on the
  same page resumes without replay. A choice in another tab applies at once. GPC/DNT are checked on every call.
- `_ga` cookies: 395 days, `cookie_update: false`. Internal traffic: `#ff-internal=on` once per browser.

## GA admin settings (see the register)
Enhanced measurement off for outbound clicks, form interactions, site search and history page changes; signals off;
ads personalization off; retention 2 months (done 13 Dec); email redaction on plus query redaction for
`email, q, id, person, family, branch, p, aId, cmsuuid, token, code, draft`; DPA accepted; Search Console linked;
custom definitions `cta_id`, `link_domain`, `error_category`, `demo_id`, `action`.
