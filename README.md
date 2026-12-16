# LoksewaQuest Virtual Study Library (Web)

A browser companion to the existing LoksewaQuest Android app. The website is being built to mirror the app's **Virtual Library + Study Hub**, while preserving the existing Avatar Studio at `/avatar.html`.

## Current web implementation

### Virtual Library
- Browser-rendered Three.js study hall with 15 desk/cubicle positions, bookshelves, windows, desk lamps and warm lighting.
- Two hall choices matching the current Android `LibraryCatalog`: `kharidar_hall` and `luxury_university_library`.
- Orbit camera, zoom and touch-friendly directional camera controls.
- Live desk occupancy display, atomic Firestore desk claiming, stand-up, local avatar movement and 25-second presence heartbeat.
- Firebase Authentication uses the same Firebase project as the Android app.
- Live presence from the existing Firestore `library_seats` collection (active seats only), including seat freshness checks.

### Study Hub
- Loads the same Supabase tables as Android: `study_exams`, `study_papers`, `study_sections`, `study_topics`, and `study_questions`.
- Exam → Paper → Section → Topic navigation.
- Search, local saved-topic filter, topic reader, important points, related study questions.
- Reader font sizing, sepia mode, and previous/next topic navigation.
- The reader sanitizes HTML notes before displaying them.

### Existing Avatar Studio
- Preserved at `/avatar.html`; the previous procedural Three.js avatar creator and GLB export remain available.

## Existing backend connections

- Firebase project: `loksewaquest-227b6` (same Firebase project as the Android app).
- Firestore presence collection: `library_seats` (live reads plus the signed-in user's seat claim, stand-up, position updates and heartbeat).
- Supabase project: `edyirdedkiarguvurpxq`.
- Study content is fetched using the project's public Supabase anon key. This key is intended for browser use and must be protected by the project's existing RLS policies.
- No service-account credentials, private keys, or Supabase service-role keys are included.

## Important integration status

This is the first browser implementation milestone, **not yet a complete parity release**.

Not yet connected:
- Atomic Firestore desk claiming, movement/heartbeat writes, stand-up and disconnect cleanup.
- Full remote avatar rendering and 12-state animation blending.
- Friends, room overflow, chat/invites, cheers/emotes and social leaderboards.
- Daily missions, achievements, furniture shop and inventory.
- Cloud-synced bookmarks, completed-topic progress and reading position.
- The Android app's bundled Kharidar fallback syllabus catalog (web currently loads remote Supabase content).
- Background audio, notification handling and mobile app lifecycle behaviours.

The focus timer runs in the browser tab and submits completed sessions to the existing `coin-system` Edge Function. The server checks elapsed time, duplicate session keys and daily reward limits before awarding coins and Rank Points. Keep the browser tab open for the full session; background timer recovery is not implemented.

## Firebase setup
1. Enable the same sign-in providers already used by LoksewaQuest.
2. Add the deployed website domain under Firebase Authentication → Settings → Authorized domains.
3. Keep Firestore rules as the source of access control. Do not weaken rules for the website.

## Deploy
The repository includes a Vercel configuration and GitHub Pages workflow. Deploy from the repository root with no build command; the website is static ES modules.

- Main website: `/`
- Avatar Studio: `/avatar.html`

## Mobile support
The layout is responsive for Android phones. The 3D hall uses orbit/zoom gestures and on-screen directional controls. For low-end devices, a later graphics-quality selector should reduce pixel ratio, lighting and scene complexity.
