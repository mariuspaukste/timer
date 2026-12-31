# Breathing timer

Breathing patterns and isometric hold timers in one small web app. It works offline once added to the Home Screen.

Open https://mariuspaukste.github.io/timer/ in Safari, then Share, Add to Home Screen.

No build step:

- `index.html` is the app: timers, screens, photos.
- `plan.js` holds the exercise list and makes stacks from what you like. Add an exercise by adding a line. Test it with `node plan.test.js`.
- `figure.js` draws the 3D figure and holds its poses. Used by the Guide, by stacks and by `yoga.html`.
- `sw.js` keeps the app working offline.
- `3d.html` and `yoga.html` are experiments: photos with depth (maps in `depth/`), and a yoga flow.
