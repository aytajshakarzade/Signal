# Mimo and the Signal Studio tour

The homepages use a local WebGL 2 scene with illustrated fallbacks. The product preview uses the existing sample tabs. No account data or analytics events enter the renderer.

- Edit the geometry and materials in `model.js`. Scene poses, animation and rendering live in `studio.js`.
- The lightweight controller in `../public/assets/experience.js` owns the captions, scroll position, optional sound and input. It imports the renderer only for a visible public homepage.
- From this directory run `npm ci` and `npm run build` after editing the artwork. Commit the generated bundle, fonts and license files in public/assets. The web service deploys them directly and needs no additional build step.
- The WebP stills are captured from a 1280 × 1024 transparent canvas with `createStudio(canvas)` and poses `{p:0,quiet:true}`, `{p:1,quiet:true}` and `{p:2,quiet:true}`. The localized share cards use a 1200 × 630 viewport.

Run `npm test` at the repository root. For browser checks, visit / and /en. Verify click, drag, touch scrolling, pause, sound, keyboard navigation, dark mode and the sample plan. Test again with reduced motion and WebGL disabled. The analytics choice and account forms must still work independently of the 3D layer.
