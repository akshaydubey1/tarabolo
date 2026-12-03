// Native image picker (photo library). Returns base64 for the server's floor-plan reader.
import * as ImagePicker from 'expo-image-picker';
export interface PickedImage { uri: string; base64: string; mediaType: 'image/jpeg'; blob: Blob | null }

export async function pickImage(): Promise<PickedImage | null> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) return null;
  const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], base64: true, quality: 0.7, allowsEditing: false });
  if (res.canceled || !res.assets?.[0]?.base64) return null;
  const a = res.assets[0];
  return { uri: a.uri, base64: a.base64!, mediaType: 'image/jpeg', blob: null };
}
