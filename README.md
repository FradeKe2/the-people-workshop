# The People Workshop

Free, hand-made steam locomotives for the Trainz railway simulator.

The site is `index.html`, with its styles in `assets/styles.css` and its script in `assets/app.js`, published with GitHub Pages. Keep CSS and JavaScript in those files: the page's security policy blocks inline styles and scripts.

## Adding a locomotive

In `assets/app.js`, find the `LOCOS` array and add a line:

```js
{name:'Locomotive Name', wheels:'4-6-2', railway:'Railway Company', desc:"Short description.", status:'available', link:'https://…/file.cdp', credits:'', sha256:''},
```

- `status`: `available` or `preparing`
- `link`: URL of the .cdp file, for example a file attached to a Release of this repository
- `credits`: name any other author whose work is included, or leave empty
- `sha256`: checksum of the .cdp file (Windows: `certutil -hashfile file.cdp SHA256`, macOS/Linux: `shasum -a 256 file.cdp`)
- Delete the template line (`template:true`) once a real locomotive is added

## Contact address

Set `CONTACT_EMAIL` at the top of `assets/app.js`.

## Copyright

© FradeKe2. All 3D models, textures, animations, scripts, images and text are original works, all rights reserved. See the licence on the site's Contact & Legal page. The code of this page is not licensed for reuse either.
