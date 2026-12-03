// Web: served from the app's own files (works under any sub-path).
import type { ImageSourcePropType } from 'react-native';
const base = (globalThis as { __AV_BASE__?: string }).__AV_BASE__ ?? '/';
export const LOGO: ImageSourcePropType = { uri: `${base}brand/logo.jpg` };
