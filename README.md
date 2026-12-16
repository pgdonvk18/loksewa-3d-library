# LoksewaQuest 3D Library

Standalone, mobile-first 3D asset library companion for the LoksewaQuest Android app.

## Implemented
- Responsive landing page, catalog, search and category filters.
- Three.js interactive previews with orbit controls and procedural fallback models.
- Firebase Web Authentication scaffold: email/password and Google popup.
- Six catalog entries mapped to source asset paths in the Android repository.
- The Android app, Firestore rules and Supabase backend have not been modified.

## Connect the existing Firebase project
1. Open Firebase Console and select the SAME Firebase project used by LoksewaQuest Android.
2. Project settings → General → Your apps → Add app → Web. Register a web app named LoksewaQuest 3D Library.
3. Copy its web config into src/firebase-config.js.
4. Authentication → Settings → Authorized domains: add pgdonvk18.github.io (or your custom domain).
5. Ensure Email/Password and Google providers are enabled if you want those login methods.

Do not create a second Firebase project. Same Firebase project means same Firebase user identity and UID. Browser sign-in is a separate session from the Android app's local session; it does not automatically share the active login state.

Never put service-account JSON, private keys or Supabase service-role keys in frontend files. Firebase web config is public client configuration, not an admin credential.

## Publish with GitHub Pages
Repository Settings → Pages → Deploy from a branch → main → / (root) → Save.
Expected URL: https://pgdonvk18.github.io/loksewa-3d-library/

## Transfer the real GLB assets
The Android source references:
- app/src/main/assets/avatars/male_avatar.glb
- app/src/main/assets/avatars/female_avatar.glb
- app/src/main/assets/avatars/male2_avatar.glb
- app/src/main/assets/rooms/luxury_university_library/SmallLuxuryUniversityLibrary_Runtime.glb

Copy them into this repository:
- assets/avatars/male_avatar.glb
- assets/avatars/female_avatar.glb
- assets/avatars/male2_avatar.glb
- assets/environments/SmallLuxuryUniversityLibrary_Runtime.glb

The viewer already points to these locations and shows procedural models until the real files are present. For large binaries, use Git LFS where appropriate.

## Next stages
1. Transfer and validate the actual GLB files and thumbnails.
2. Add saved collections using a reviewed Firestore schema with Firebase UID ownership and restrictive security rules.
3. Add download permissions and metadata.
4. Connect Supabase only for server-authoritative features that need the existing coin/library economy. Never expose server secrets in browser code.
