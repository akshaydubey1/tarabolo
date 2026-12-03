// Extends app.json. EXPO_BASE_URL=/app builds the web app to live under /app on the Tara Bolo website.
import type { ConfigContext, ExpoConfig } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => {
  const base = process.env.EXPO_BASE_URL;
  return {
    ...(config as ExpoConfig),
    experiments: { ...(config.experiments ?? {}), ...(base ? { baseUrl: base } : {}) },
  };
};
