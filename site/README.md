# The page at intentverification.dev

The files in `public/` are served as they are. `public/index.html` is written by
`generate.mjs`; edit the files it is made from, never the page itself.

| File | What it holds |
|---|---|
| `settings.json` | The command name, the repository's address, the page's address, and whether the page is announced. Each is written here and nowhere else. |
| `page.html` | The page's text and structure, with `{{name}}` where a setting or an output goes |
| `excerpts.json` | What the tool printed when the handover example was run. Recorded, never edited. |
| `claims.json` | Every claim on the page with the passage in this repository that backs it |
| `public/styles.css`, `public/*.js` | The look, the theme button and the copy buttons |
| `public/_headers`, `public/robots.txt`, `public/404.html` | Response headers, crawler rules and the page for an unknown address |
| `art/` | The sources of `card.png` and the touch icon. Export them from a browser at 1200 × 630 and 180 × 180. |
| `wrangler.jsonc` | The Cloudflare settings |

## Change the page

```sh
node site/generate.mjs
npx vitest run tests/site
```

Commit the generated page with the change. The tests fail when the page is not the
generated one, when a command or an output is no longer the tool's, and when a claim's
source no longer says it.

When the tool's output changed, record it again first (this runs the handover example):

```sh
RECORD_SITE_EXCERPTS=1 npx vitest run tests/site/excerpts.test.ts
```

Until the tool has the command `ivk`, the page shows that name in place of the present
one, in commands and in outputs. Once it has, record the outputs again.

## Preview

```sh
python3 -m http.server -d site/public 8080
```

Then open http://localhost:8080. For the headers and the page for an unknown address as
Cloudflare serves them, run `npx wrangler dev` in `site/`.

## Deploy (the owner)

Wrangler runs through `npx` and is not a dependency of this repository.

1. Put the domain `intentverification.dev` on a Cloudflare account.
2. In `site/`, sign in and deploy:

   ```sh
   npx wrangler login
   npx wrangler deploy
   ```

3. In the Worker's settings, under Domains & Routes, add the custom domains
   `intentverification.dev` and `www.intentverification.dev`. Cloudflare makes the DNS
   records and the certificate.
4. Add a Redirect Rule from `https://www.intentverification.dev/*` to
   `https://intentverification.dev/${1}`, status 301, keeping the query string.
5. Check it:

   ```sh
   curl -sI https://intentverification.dev/
   curl -sI https://www.intentverification.dev/
   curl -sI https://intentverification.dev/nothing-here
   ```

   The first answers `200` with a `Content-Security-Policy`, the second `301` to the main
   address, the third `404`.

## Announce the page (the owner decides)

Until then the page carries `noindex`. `robots.txt` stays open, because a crawler that
may not read the page never sees the `noindex`. Two things have to be true first:

- The repository is public. Until then the links to it and the install steps fail for
  visitors.
- The tool installs the command `ivk`: the rename (the change `product-name`) is on
  `main`. Until then the install steps give a visitor only `openintend`, and the next
  command on the page fails. A test refuses an announced page before that.

Then:

1. Record the outputs again under the new name:
   `RECORD_SITE_EXCERPTS=1 npx vitest run tests/site/excerpts.test.ts`
2. Set `"announced": true` in `settings.json`.
3. Run `node site/generate.mjs` and `npx vitest run tests/site`.
4. Merge, then deploy again.
