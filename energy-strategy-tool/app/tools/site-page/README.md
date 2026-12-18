# The "Advanced site planning" page

A page on its own: the Site tab's "Site in 3D" for the opening study and its leader. A plan above it lets the engineer draw a site outline by clicking its corners; each building then takes its own place inside it (`placeEachOnSite`, OPEN-QUESTIONS 325), and the page gives the most IT the site holds with all the infrastructure it needs (`campusForSite`, OPEN-QUESTIONS 326 and 327). It is made from the tool's own code, so it can go out of date but cannot disagree with the tool it was built from. It makes no network request.

From `energy-strategy-tool/app/`:

```
node tools/site-page/build.mjs <out.html>                                       # a few seconds; uses the leader kept in option.json
node --max-old-space-size=6000 tools/site-page/build.mjs <out.html> --run       # about 3 minutes; runs the opening study again and keeps its leader
```

| File | What it is |
|---|---|
| `page.jsx` | The page: heading, key figures, the engine switch, the 3D view and its notes |
| `page.css` | The page's own styles, on top of the tool's |
| `option.json` | The leader of the opening study, as the last `--run` left it |
| `build.mjs` | Puts them in one HTML file |

The picture itself comes from `src/components/site/siteScene.js` (what stands where) and `Site3D.jsx` (the drawing).

It is published as a private Claude page; `STATUS.md` has the link. Publish a new version of that page, not a new page.
