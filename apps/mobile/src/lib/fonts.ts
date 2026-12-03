// Handwriting font for the roadmap letter on iOS/Android.
import { useFonts } from 'expo-font';
export const HAND = 'Kalam';
export const HAND_BOLD = 'Kalam-Bold';
export function useAppFonts(): boolean {
  const [ok] = useFonts({
    [HAND]: require('../../public/fonts/Kalam_400Regular.ttf'),
    [HAND_BOLD]: require('../../public/fonts/Kalam_700Bold.ttf'),
  });
  return ok;
}
