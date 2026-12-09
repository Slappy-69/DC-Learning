# Test logs, work packages 39 and 40 (2026-12-09)

All on the cloud computer of the build session (Linux, two cores, Node 22.23.5, Chromium 158, Inter as the system font unless said), from the working copy of `feature/visual-rework`. The code each log ran on (Haiku check H5 asked for this):

| Log | Code it ran on |
|---|---|
| a, browser, package 39 | package 39 before the Sonnet fixes (between 6d6f094 and 3ffb7f3, not committed at the time) |
| b, browser, review fixes | the content of 3ffb7f3, except the tier glyph tried for N-4 (taken out before the commit) |
| c, browser, package 40 inputs | package 40 part-built (between 3ffb7f3 and 667c326) |
| d, full browser run (51/52) | the content of 667c326 without the B27 fix |
| e, after the B27 fix (3/3) | the content of 667c326 |
| f, B48 layout (3/3) | the content of 487e54e |
| g, DejaVu Sans font (6/6) | the content of 487e54e, with system-ui and sans-serif mapped to DejaVu Sans (GitHub's font) |
| h, after H5 (3 of 4; B7 failed alone because it needs B6 before it) | 487e54e plus the H5 fixes (the next commit) |
| i, B2 to B7 (6/6) | the same as h |
| node-2026-12-09-full (131/131) | the content of 667c326 |

GitHub's own run on 487e54e (run 48300832829) passed: Node tests, build, installable web app and browser tests.
