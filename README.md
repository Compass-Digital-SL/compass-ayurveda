# Lilywick · Compass Digital concept

A showcase landing page for a fictional ayurveda house in Colombo. Static HTML, CSS and JS with a three.js scene. No build step is needed to serve it.

Live: https://compass-ayurveda.vercel.app/

## Run it

Serve the folder with any static server, for example `npx serve .`, and open it. The 3D starts only where WebGL is available; otherwise the page shows its still layout.

## Files

- `index.html`, `style.css`, `script.js`: the page.
- `src/scene.js`: the three.js scene source.
- `assets/js/scene.js`: the bundled scene the page loads.
- `assets/vendor/`: GSAP and ScrollTrigger.
- `assets/fonts/`: Rozha One and Sora.
- `DESIGN.md`, `CREDITS.md`, `PROJECT-HANDOVER.md`.

## Rebuild the scene

After changing `src/scene.js`:

```
npm i --no-save three@0.187.0 esbuild@0.28.2
npx esbuild src/scene.js --bundle --format=esm --minify --target=es2020 --outfile=assets/js/scene.js
```

## Test

```
npm test
```

Checks the page's head tags, images, local paths, contacts and that the 3D starts last in `script.js`. CI runs it on Node 20 and 22.

## Deploy

Vercel, production branch `main`, no framework, no build command, output directory `.`.
