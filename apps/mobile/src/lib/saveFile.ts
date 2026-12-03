// iOS/Android: write the file to the cache folder and open the share sheet (save to Files, Drive, email…).
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
export type SaveOutcome = 'saved' | 'declined' | 'unavailable';
export async function saveFile(data: Blob | string, filename: string, mime = 'application/json'): Promise<SaveOutcome> {
  try {
    const f = new File(Paths.cache, filename);
    if (f.exists) f.delete();
    f.create();
    f.write(typeof data === 'string' ? data : new Uint8Array(await data.arrayBuffer()));
    if (!(await Sharing.isAvailableAsync())) return 'unavailable';
    await Sharing.shareAsync(f.uri, { mimeType: mime, dialogTitle: filename });
    return 'saved';
  } catch { return 'unavailable'; }
}
