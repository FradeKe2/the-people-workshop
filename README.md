# The People Workshop

Free, hand-made steam locomotives for the Trainz railway simulator.

The whole site is one file, `index.html`, published with GitHub Pages.

## Adding a locomotive

In `index.html`, find the `LOCOS` array and add a line:

```js
{name:'Locomotive Name', wheels:'4-6-2', railway:'Railway Company', desc:"Short description.", status:'available', link:'https://…/file.cdp', credits:''},
```

- `status`: `available` or `preparing`
- `link`: URL of the .cdp file, for example a file attached to a Release of this repository
- `credits`: name any other author whose work is included, or leave empty
- Delete the template line (`template:true`) once a real locomotive is added

## Contact address

Set `CONTACT_EMAIL` at the top of the script in `index.html`.

## Copyright

© FradeKe2. All 3D models, textures, animations, scripts, images and text are original works, all rights reserved. See the licence on the site's Contact & Legal page. The code of this page is not licensed for reuse either.
