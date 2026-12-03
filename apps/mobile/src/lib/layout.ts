// Screen-size helpers. Phones keep the mobile layout; laptops, desktops and large tablets
// (1024 px and wider) get a sidebar and wider, multi-column content.
import { useWindowDimensions } from 'react-native';

export const WIDE_MIN = 1024;
export const SIDEBAR_W = 248;
export function useWide() {
  const { width } = useWindowDimensions();
  return width >= WIDE_MIN;
}
