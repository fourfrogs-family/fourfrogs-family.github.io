# Consent-based GA4 on fourfrogs.family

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
| sign_up | method=waitlist | endpoint said ok (same for new and repeat: never reveals membership) |
| waitlist_error | error_category: invalid_email, busy, timeout, network, response, error | a failed attempt |
| language_select / country_select | language / country (ISO code) | homepage preference, measured separately |
| preference_clear | none | "Forget" on the homepage picker |
| site_error | error_category: script, promise, resource_img, resource_script, resource_link | max 3 per page |

Mark `sign_up` as a key event. Confirmed registrations still come from the waitlist sheet, not GA.

## GA admin settings to set once (Halley's account)
1. Data streams > Web > Enhanced measurement: turn **off** Outbound clicks, Form interactions, Site search and
   "Page changes based on browser history events" (ff-analytics.js sends its own; leaving them on double counts).
   Page views and Scrolls can stay on.
2. Data collection: Google signals **off**. Granular location and device data: on (needed for region reports).
3. Ads personalization: off for all regions. No Google Ads or other ad product links.
4. Data retention: 14 months (the privacy notice says "up to 14 months").
5. Data redaction (web stream): email redaction on; add query parameter redaction for `email, q, id, token, code`.
6. Account settings: accept the Data Processing Terms (Google as processor).
7. Product links > Search Console: link the `fourfrogs.family` property.
8. Custom definitions (to report the params): event-scoped `cta_id`, `link_domain`, `error_category`, `language`, `country`, `method`.
