# LoksewaQuest 3D Avatar Studio

A standalone, mobile-first avatar creator for the LoksewaQuest ecosystem.

## Current studio features
- Original procedural stylized male and female characters; no previous avatar assets are required.
- Live Three.js preview with drag-to-rotate, zoom and auto-rotation.
- Skin tone, hairstyle, face shape, eye style and accessory controls.
- Casual, formal and sport outfit presets with color choices.
- Height and body-build sliders.
- Save a preset locally on the current device.
- Export the generated character as a binary GLB file.
- Firebase email/password and Google sign-in scaffold for the same Firebase project as LoksewaQuest Android.

## Firebase account connection
1. Select the SAME Firebase project used by the LoksewaQuest Android app.
2. Project settings → General → Your apps → Add app → Web.
3. Register the website and copy the web config into src/firebase-config.js.
4. Authentication → Settings → Authorized domains: add pgdonvk18.github.io (or your chosen custom domain).
5. Ensure the sign-in providers needed by the website are enabled.

Same Firebase project means the same Firebase identity and UID. Browser login does not automatically share the Android app's local signed-in session. Do not create a second Firebase project. Never place service-account JSON, private keys or Supabase service-role keys in frontend code.

## Publish
GitHub repository Settings → Pages → Build and deployment → GitHub Actions. The workflow in .github/workflows/pages.yml deploys the root website on pushes to main.

Website URL: https://pgdonvk18.github.io/loksewa-3d-library/

## Important current limitations
- Saved avatar presets currently use browser local storage, so they remain on the device/browser where they were created. Cloud sync is not connected yet.
- GLB export is a first-pass procedural mesh export. It is not yet a production character rig and does not include skeletal animation.
- The current body meshes are stylized primitives assembled procedurally. The next quality stage is custom topology, improved facial features, rigging, clothing fit and animation.
- No old avatar files are needed or referenced by the new studio.

## Planned next stages
1. Improve character mesh quality and add more facial/body customization.
2. Add skeletal rigging, idle/walk animations and pose presets.
3. Connect saved avatars to Firestore with per-user ownership rules.
4. Add downloadable outfits, accessories and community asset packs.
5. Add an avatar import/preview flow to the LoksewaQuest app if desired.
