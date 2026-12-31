# Cut

An action game on the outside of a stained glass lamp. You are a glass dragonfly that came loose from the picture. Your slash is how you move, everything it crosses really splits along that line, and every kill lights more of the lamp.

**Play it at [flwe.nl/cut](https://flwe.nl/cut/).** Working title, early version: one lamp is playable, from title to boss.

    npx serve .

A push to `main` publishes to flwe.nl, without `plan/` and `studies/`.

- `src/`: the game, plain modules without a build step. `lamp.js` paints the lamp and keeps the light of every pane, `gfx.js` renders the lamp, the room and all loose glass, `bugs.js` holds the creatures, `fight.js` the rules, waves and the carp, `glass.js` the coloured pieces for your wings, `sound.js` makes all music and effects, `main.js` input, menu and loop. `geom.js` cuts polygons
- `plan/`: the plan for the full game (open `index.html`). `lamp-studies.js` is `src/lamp.js` with the painted studies for the poppy, autumn and winter lamps; set `window.__scene` to `poppy`, `web` or `owl` before it paints

Earlier studies in `studies/`, kept for reference:

- `sketch/`: the first playable sketch, a demo until you press Play. Throwaway code, throwaway look
- `styles/`: four art styles on the same cutting game, switch with 1 to 4 (`npx serve studies/styles`). `geo.js` cuts polygons, `art.js` holds the characters, `stage.js` the backdrops, `gl.js` one shader per material, `game.js` the fight. `lab.html` is the bare scene, for screenshots
- `glass/`: five takes on glass, switch with 1 to 5 (`npx serve studies/glass`). `sim.js` is the fight without any looks (plus the glass cutting and WebGL helpers); `daylight.js`, `rose.js`, `lampshade.js` (lit and unlit) and `crystal.js` (real 3D) each bring their own camera, figures and light. `lab.html` is the bare scene
