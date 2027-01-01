# Cut

An action game on the outside of a stained glass lamp. You are a glass dragonfly that came loose from the picture. Your slash is how you move, everything it crosses really splits along that line, and every kill lights more of the lamp.

**Play it at [flwe.nl/cut](https://flwe.nl/cut/).** Working title, early version: a night begins outside a dark house in the rain, and every lamp you relight leaves a window lit for good. A whole night is playable, four lamps for the seasons and a last fight at dawn. After each lamp you cut one of two doors: each shows the lamp behind it and the glass that comes with it, so the order of the lamps changes from night to night. Spring is a pond, with a carp behind the glass. Summer is a poppy field in the wind: with it your cut goes much further, against it hardly at all, and a mantis catches you if you come from the front. Autumn is a wood full of threads: they hold you, and what hangs from them falls when you cut them. Winter is a night where light gives you away to an owl. At dawn you are back at your own lamp, where the Snuffer comes for the last light: a hand made of shadow, that your blade only catches where there is light behind it.

Mouse and keyboard, gamepad and touch all work. On a phone the left thumb flies and the right one aims and cuts. The first touch fills the screen; an iPhone needs the page on its home screen for that. On screens wider than 16:9 you see more of the room on both sides, the rules stay the same. Win a night and the next one opens, up to nine, and each has a rule of its own: wasps with a hornet inside, brass that has to be broken first, the Snuffer's fingers at every lamp, twins that bring each other back, wind everywhere, barred doors, and then combinations. Gentle nights, in the menu, are slower and forgive more; what you find in them counts just the same.

    npx serve .

A push to `main` publishes to flwe.nl, without `plan/` and `studies/`.

- `src/`: the game, plain modules without a build step. `lamp.js` paints the lamp and keeps the light of every pane, `gfx.js` renders the lamp, the room and all loose glass, `bugs.js` holds the creatures, `fight.js` the rules, waves and the carp, `hall.js` the hallway with the doors between two lamps, `nights.js` the rules of the later nights, `glass.js` the twenty kinds of glass and the pairs that strengthen each other, `powers.js` what the eight newest ones do and how you uncover them, `house.js` the house outside and what it remembers (in the browser's local storage: lit windows, nights won, glass found), `summer.js` the wind, seed pods, grasshoppers, hornets and the mantis, `autumn.js` the threads, what hangs from them and the spiders, `winter.js` the owl, white moths and frost, `dawn.js` the Snuffer and the way back into the picture, `glass.js` the coloured pieces for your wings, `sound.js` makes all music and effects, `main.js` input, menu and loop. `geom.js` cuts polygons
- `plan/`: the plan for the full game (open `index.html`). `lamp-studies.js` is `src/lamp.js` with the painted studies for the poppy, autumn and winter lamps; set `window.__scene` to `poppy`, `web` or `owl` before it paints

Earlier studies in `studies/`, kept for reference:

- `sketch/`: the first playable sketch, a demo until you press Play. Throwaway code, throwaway look
- `styles/`: four art styles on the same cutting game, switch with 1 to 4 (`npx serve studies/styles`). `geo.js` cuts polygons, `art.js` holds the characters, `stage.js` the backdrops, `gl.js` one shader per material, `game.js` the fight. `lab.html` is the bare scene, for screenshots
- `glass/`: five takes on glass, switch with 1 to 5 (`npx serve studies/glass`). `sim.js` is the fight without any looks (plus the glass cutting and WebGL helpers); `daylight.js`, `rose.js`, `lampshade.js` (lit and unlit) and `crystal.js` (real 3D) each bring their own camera, figures and light. `lab.html` is the bare scene

Settings (`src/settings.js`) hold the volume of music and effects, screen shake, soft flashes, sharpness, vibration, hold or press twice to aim, your own keys, and which thumb flies. Menus work with mouse, touch, arrow keys and a gamepad.

## Statistics

Cut can count anonymously how runs go (where they end, what breaks wings, which glass is chosen). It is off as long as `WHERE` in `src/count.js` is empty. What is counted is in [privacy.html](privacy.html); the receiver and how to set it up are in [stats](stats/README.md).
