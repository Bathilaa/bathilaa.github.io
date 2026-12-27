# bathila.com

Plain HTML, CSS and JavaScript on GitHub Pages. There's no build step: edit a file, push it to `main`, and the site updates.

- `index.html`: the home page. Each section opens beside its planet when 3D works, and is part of a normal scrolling page when it doesn't.
- `projects/`, `research/`: the full pages.
- `css/site.css`: colours are at the top.
- `js/home.js`: menu, panels and scrolling from planet to planet. `js/scene.js`: planets, belt and camera. `js/voyager.js`: the Voyager 1 model.
- `js/github.js`: draws the last year of GitHub activity from `data/github.json`. `.github/workflows/github-activity.yml` updates that file every morning.
- `vendor/three.min.js`: three.js r149 (MIT). Icons are from Tabler (MIT).
- `tests/check.js`: run `node tests/check.js` after a change (needs Playwright).

To see it on your computer, run `python3 -m http.server` in this folder and open http://localhost:8000.
