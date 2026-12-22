# Site starter

A Next.js 16 / React 19 / Tailwind starter for local-business websites (plumbers, electricians, contractors,
cleaners and other trades). [Site Studio for Hermes](https://github.com/sneakyhipp0/hermes-site-studio) builds each
new site from it: its **New site** wizard, **Remix design**, owner questions and rebuild all run the scripts here.
It also works on its own, by hand.

- One content file (`content/site.json`) holds the business, services, service areas and theme; pages, menus,
  sitemap and structured data come from it.
- 12 optional blocks: service areas, reviews, FAQ, financing, emergency service, gallery, brands, specials,
  maintenance plans, careers, an announcement bar and a blog ("Tips and news": posts in Markdown, shown on their
  date). A new site keeps only the blocks it lists.
- Social profile links (`business.social`) in the footer and the structured data.
- Visitor counting with Vercel Web Analytics (no cookies), plus two events Site Studio reads: "Form sent" (only after
  an email really went out) and "Call tap" (any phone link). Turn Web Analytics on in the Vercel project to collect them.
- Ready-made looks (colors, fonts, layout) and random remixes, with undo.
- A contact form that sends through Resend or Gmail/SMTP (set on the host), with a call/text/email fallback when
  neither is set up.
- Content checks: placeholders like `[[ASK: license number]]` mark facts only the business owner can give, and the
  checker lists them before a site goes live.

## Requirements

Node.js 22 or newer.

## Try it

```
npm install
npm run dev        # http://127.0.0.1:4471, the demo business in content/site.json
npm test
```

## Make a site by hand

```
node scripts/assemble.mjs examples/demo-base.json ../my-new-site
cd ../my-new-site && npm install && npm run dev
```

The spec is a complete `content/site.json` for the new business (see `examples/`). Blocks it does not list are
removed completely: their pages, menu links and sitemap entries. Starter-only files (these scripts, the examples
and the demo images) are left out of the new site.

Other scripts (each prints its usage at the top of the file):

| Script | What it does |
|---|---|
| `scripts/new-site.mjs` | A new site from the New-site wizard's answers (name, trade, phone, areas, services, look, logo, photos). |
| `scripts/remix.mjs` | A site's design: list or apply ready-made looks, suggest random remixes, apply a theme, undo. |
| `scripts/check-content.mjs` | Problems and open owner questions in a content file. |
| `scripts/drafts.mjs` | Owner questions and drafted wording for Site Studio's design agent, with a checker for each draft. |

## Contact form

Set these on the host (for example Vercel → Settings → Environment Variables):

- Resend: `RESEND_API_KEY` and `FORM_FROM` (an address on a domain added in Resend), or
- Gmail / SMTP: `SMTP_USER`, `SMTP_PASS` (a Gmail app password) and optionally `SMTP_FROM`.

Without either, the form shows a call / text / email fallback instead of failing.

`/api/contact/check` lets Site Studio check, once a day, that the form's email login still works (it logs in and
straight out; nothing is sent). It answers only requests carrying the site's own check key (`STUDIO_CHECK_TOKEN` on the
host); to anyone else it is a missing page.

## License

MIT. See [LICENSE](LICENSE).
