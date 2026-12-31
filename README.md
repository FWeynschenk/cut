# Cut

A sword fighter in a shadow theatre. Your slash is how you move, and everything it crosses really splits along that line.

Working title. In development: the art style is being chosen.

    npx serve sketch

- `sketch/`: the first playable sketch, a demo until you press Play. Throwaway code, throwaway look
- `styles/`: four art styles on the same cutting game, switch with 1 to 4 (`npx serve styles`). `geo.js` cuts polygons, `art.js` holds the characters, `stage.js` the backdrops, `gl.js` one shader per material, `game.js` the fight. `lab.html` is the bare scene, for screenshots
- `glass/`: five takes on glass, switch with 1 to 5 (`npx serve glass`). `sim.js` is the fight without any looks (plus the glass cutting and WebGL helpers); `daylight.js`, `rose.js`, `lampshade.js` (lit and unlit) and `crystal.js` (real 3D) each bring their own camera, figures and light. `lab.html` is the bare scene
