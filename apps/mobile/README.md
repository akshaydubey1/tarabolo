# Tarabolo app (iOS · Android · Web)

```bash
npx expo start          # press i / a / w, or scan with Expo Go
npx expo export --platform web --output-dir dist   # static web build
npx eas-cli@latest build --platform all            # store builds
```

Screens live in `src/app` (Expo Router). Shared UI is in `src/components`; state, purchases and the AI client are in `src/lib`.
