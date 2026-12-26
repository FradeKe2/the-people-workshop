# The People Workshop

Free steam locomotives for the Trainz railway simulator.
Live site: https://fradeke2.github.io/the-people-workshop/ (English only; the old `/fr/` address redirects there)

## Files

| File | What it is |
| --- | --- |
| `index.html` | English page (home, depot, locomotive pages, contact and legal) |
| `fr/index.html` | Redirect from the old French address to the English site |
| `assets/data.js` | All content: locomotives, news, workbench, community links |
| `assets/app.js` | Page logic (navigation, counters, news) |
| `assets/styles.css` | All styles |
| `assets/fonts/` | IBM Plex Sans and Mono, SIL Open Font License (`LICENSE.txt`) |
| `locos/<id>/index.html` | One page per locomotive, **generated** by `tools/build.mjs`: do not edit by hand |
| `assets/render.js` | How a locomotive's card and page are drawn (used by the site and by the generator) |
| `assets/og/<id>.jpg` | Preview image shown when a locomotive's page is shared, made by `tools/og.py` |
| `feed.xml`, `sitemap.xml` | **Generated** by `tools/build.mjs` |
| `404.html` | “Wrong track” page shown for unknown addresses |

Keep CSS and JavaScript in their files: the security policy of the pages blocks inline styles and scripts.

## Adding a locomotive

1. **Publish the file as a GitHub Release.** In this repository: *Releases* → *Draft a new release* → tag like `up-4-6-2-v1.0`, title with the locomotive name, drag the `.cdp` file into the assets box, *Publish release*. Right-click the `.cdp` file in the release → copy the link. GitHub shows the download count of each file on the release.
2. **Compute the checksum** of the `.cdp` file:
   Windows `certutil -hashfile file.cdp SHA256` · macOS/Linux `shasum -a 256 file.cdp`
3. **Add screenshots** to `assets/locos/` (JPEG, PNG or WebP, ideally 1600×900).
4. **Add an entry** to `locos` in `assets/data.js` (JSON: double quotes, no trailing commas):

```json
{
  "id": "my-locomotive",
  "name": "Locomotive Name",
  "wheels": "4-6-2",
  "railway": "Railway Company",
  "desc": {"en": "English description.", "fr": "Description en français."},
  "status": "available",
  "images": ["assets/locos/my-locomotive-1.jpg", "assets/locos/my-locomotive-2.jpg"],
  "kuid": "<kuid:123456:1001>",
  "trainz": ["Build 4.6+"],
  "version": "1.0",
  "size": "48 MB",
  "released": "2027-01-15",
  "link": "https://github.com/FradeKe2/the-people-workshop/releases/download/…/file.cdp",
  "sha256": "64 hexadecimal characters",
  "credits": "",
  "deps": [{"name": "Dependency name", "kuid": "<kuid:000000:00000>", "url": ""}],
  "changelog": [{"version": "1.0", "date": "2027-01-15", "notes": {"en": "First release.", "fr": "Première version."}}]
}
```

- `id`: lowercase letters, digits and hyphens; the page address becomes `locos/my-locomotive/`.
- `trainz`: write `Build 4.6+` and the site adds the game itself (“TRS19 or later”).
- `status`: `available` or `preparing`.
- `images`: only files under `assets/`; other addresses are ignored for security.
- `link` and dependency `url`: only `https://` links are shown.

5. **Add a news item** to `news` (`date`, `title`, `text`, each text with `en` and `fr`).
6. Run `python3 tools/images.py` (light pictures) and `python3 tools/og.py ID` (preview image), then `node tools/build.mjs` (its page, the home page, the depot, `feed.xml`, `sitemap.xml`), then commit and push. Run `build.mjs` after any change to `data.js`: the pages do not change without it.

## Workbench and community

- `workbench.projects`: one entry per project in progress, shown as a dashboard on the home page:

```json
{"loco": "p38-0001", "name": "P38-0001",
 "note": {"en": "No cab interior planned.", "fr": "Pas d'intérieur de cabine prévu."},
 "stages": [
   {"name": {"en": "3D model", "fr": "Modélisation 3D"}, "status": "wip"},
   {"name": {"en": "Textures", "fr": "Textures"}, "status": "done"},
   {"name": {"en": "Script & tests", "fr": "Script et tests"}, "status": "done"}
 ]}
```

  `status` is `done`, `wip` or `todo`. `loco` (optional) links the project to its Depot page. Remove a project once it is released.
- The home page picture is the first image of the latest published locomotive, or of the first locomotive with an image while none is published.
- `community`: a list of `{"name": {"en": "…", "fr": "…"}, "text": {"en": "…", "fr": "…"}, "url": "https://…"}`. The section stays hidden while the list is empty.

## Custom domain (optional)

1. Buy a domain (for example from a French registrar such as OVHcloud or Gandi).
2. In the repository: *Settings* → *Pages* → *Custom domain*, enter it, save, then tick *Enforce HTTPS* once available.
3. At the registrar, add the DNS records GitHub lists for an apex domain, or a `CNAME` record pointing `www` to `fradeke2.github.io`.
4. Replace `https://fradeke2.github.io/the-people-workshop/` in `index.html`, `fr/index.html` and `tools/build.mjs`, and `/the-people-workshop/` in `404.html`, then run `node tools/build.mjs`.

## Contact address

The contact form (`assets/contact.js`) sends messages to the server below. They are read on its `/admin` page; no email address is published.

## Copyright

© FradeKe2. All rights reserved, including the code of this site. The 3D models and the site are made with the help of AI tools. The licence and the details are on the site's Contact and legal page.

## Server: contact form and visit counter

`counter-server/worker.js` is a small Cloudflare Worker. It keeps the messages from the contact form for 12 months, and one
visit total per page and per day. Edit the files in `counter-server/src/`, then run `node counter-server/build.mjs`. Its address is `counterApi` in `assets/data.js` and must also be in `connect-src` in the security policy of
`index.html`. To update it, paste the file into the Worker's code editor on Cloudflare and deploy. Messages and totals: `/admin`.
A new locomotive's id must be added to `DEFAULT_LOCOS` in that file, or to the Worker's `LOCOS` variable.
