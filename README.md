# bathila.com

Plain HTML, CSS and JavaScript on GitHub Pages. There's no build step: edit a file, push it to `main`, and the site updates.

- `index.html`: the home page. Each section opens beside its planet when 3D works, and is part of a normal scrolling page when it doesn't.
- `projects/`, `research/`: the full pages.
- `css/site.css`: colours are at the top.
- `js/home.js`: bigger screens, with panels and scrolling from planet to planet. `js/phone.js`: phones, one scrolling page with big planets and cards to swipe. The script at the top of `index.html` picks one.
- `js/scene.js`: the solar system, its opening and the camera. `js/bodies.js`: the planets, moons and star. `js/voyager.js`: the Voyager 1 model. `js/ship.js`: the spaceship that shows how far you've got.
- The pictures on the phone cards come from the figures in `projects/` and `research/`, matched by the `#name` in each link.
- `js/github.js`: draws the last year of GitHub activity from `data/github.json`. `.github/workflows/github-activity.yml` updates that file every morning.
- `vendor/three.min.js`: three.js r149 (MIT). Icons are from Tabler (MIT).
- `tests/check.js`: run `node tests/check.js` after a change (needs Playwright).

To see it on your computer, run `python3 -m http.server` in this folder and open http://localhost:8000.
