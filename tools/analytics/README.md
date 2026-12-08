# Consent-based GA4 on fourfrogs.family

**NOT ACTIVE.** Founder handoff, 8 Dec 2026, 11:18 am PT: no production collection until every activation gate is met
(Counsel clearance, the founder-deferred GA settings, deployed privacy notice verified, network tests, founder
authorization). `ACTIVE = false` in ff-analytics.js keeps the bar, the switch, the footer link and gtag.js off even if
this code is merged. Flip it only in the activation PR, after the founder's go. Gates are tracked in the Technical
Readiness Register, rows TR-ANL-01 to TR-ANL-10.

Founder approval, 8 Dec 2026, 10:16 am PT. GA4 property `G-NY44GRYRX8`, installed directly with gtag.js.
Tag Manager (`GTM-TG6KJ99S`) is **not** used: one direct tag gives the same events with less code, no second
loader and no risk of double counting. Leave the GTM container empty (or delete it) so nothing fires twice.

## Files
- `/ff-analytics.js`: consent bar, path allowlist, sending, events. Brand site only; never copied to archive repos.
- `tools/analytics/install.py`: adds the tag to the allowlisted pages (reads `ALLOW` from the JS); `check` fails if any
  page outside the allowlist loads it. The FAQ and Silly Gilly builders call it.
- `/privacy/#analytics`: disclosure and the on/off switch. The footer gets an "Analytics choices" link from
  ff-analytics.js, so `ff-footer.js` stays byte-identical across all four sites.

## Events (all parameters are short fixed words)
| Event | Params | When |
|---|---|---|
| page_view | (auto) trimmed page_location (path + utm_* only), referrer cut to host | each allowlisted page after consent |
| cta_click | cta_id (the `data-btn` key or `waitlist-link`) | button/CTA clicks |
| outbound_click | link_domain | link to another site |
| email_click | none | a mailto link |
| waitlist_form_start | none | first keystroke in the email box |
| waitlist_submit_attempt | none | each press of Join |
| waitlist_signup | none | endpoint said ok: a completed signup (new and repeat look the same: never reveals membership) |
| waitlist_error | error_category: invalid_email, busy, timeout, network, response, error | a failed attempt |
| language_selected / country_selected | language / country (ISO code) | homepage preference, measured separately |
| preference_clear | none | "Forget" on the homepage picker |
| site_error | error_category: script, promise, resource_img, resource_script, resource_link | max 3 per page |

Proposed by the founder, awaiting Marketing + Product & Experience definitions before any code: `demo_start`,
`demo_complete` (which demos count, and what "complete" means), `institutional_interest` (which actions count, with no
organization name sent).

Mark `waitlist_signup` as a key event.

## Consent, cookies, internal traffic
- gtag.js is not requested before Allow, so there are no cookieless pings. When it loads, every consent type defaults to
  denied and only `analytics_storage` is updated to granted.
- `_ga` cookies: 395 days (13 months), `cookie_update: false`, so later visits don't extend them. Withdrawal deletes them.
- Internal traffic: visit any measured page with `#ff-internal=on` once per browser (`#ff-internal=off` to stop). Those
  hits carry `traffic_type=internal`. In GA: Admin > Data settings > Data filters > "Internal Traffic", set to Active.

## URL parameter audit (8 Dec 2026)
Measured pages use only `utm_*` and, on migration close-ups, `j`, `trip`, `boat` (public journey ids). ff-analytics.js
drops every parameter except `utm_*` before sending. Archive pages (never measured) use `person, family, branch,
branches, book, view, id, p, d, draft, stop, line, display, centre, chart, kind, embed, paper, boat, aId, cmsuuid`.
GA query-parameter redaction list (defence in depth): `email, q, id, person, family, branch, p, aId, cmsuuid, token, code, draft`. Confirmed registrations still come from the waitlist sheet, not GA.

## GA admin settings (founder reported most done on 8 Dec; deferred items are in the register)
1. Data streams > Web > Enhanced measurement: turn **off** Outbound clicks, Form interactions, Site search and
   "Page changes based on browser history events" (ff-analytics.js sends its own; leaving them on double counts).
   Page views and Scrolls can stay on.
2. Data collection: Google signals **off**. Granular location and device data: on (needed for region reports).
3. Ads personalization: off for all regions. No Google Ads or other ad product links.
4. Data retention: Counsel recommends 2 months (founder-deferred). The privacy notice must match whatever is set.
5. Data redaction (web stream): email redaction on; add query parameter redaction for `email, q, id, token, code`.
6. Account settings: accept the Data Processing Terms (Google as processor).
7. Product links > Search Console: link the `fourfrogs.family` property.
8. Custom definitions (to report the params): event-scoped `cta_id`, `link_domain`, `error_category`, `language`, `country`, `method`.
