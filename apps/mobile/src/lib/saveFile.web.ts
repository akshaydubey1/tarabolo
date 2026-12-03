// Saves a generated file: through the Claude artifact host when present, otherwise a normal browser download.
type Downloads = { save: (r: { filename: string; data: Blob }) => Promise<{ status: string }> } | null;
let downloadsP: Promise<Downloads> | null = null;
function hostDownloads(): Promise<Downloads> {
  const host = (globalThis as unknown as { claude?: { use?: (n: string) => Promise<unknown> } }).claude;
  if (!host?.use) return Promise.resolve(null);
  if (!downloadsP) downloadsP = Promise.race([
    host.use('downloads').then((d) => (d as Downloads) ?? null).catch(() => null),
    new Promise<Downloads>((r) => setTimeout(() => r(null), 10000)),
  ]);
  return downloadsP;
}
export type SaveOutcome = 'saved' | 'declined' | 'unavailable';
export async function saveFile(data: Blob | string, filename: string, mime = 'application/json'): Promise<SaveOutcome> {
  const blob = typeof data === 'string' ? new Blob([data], { type: mime }) : data;
  const d = await hostDownloads();
  if (d) {
    try { await d.save({ filename, data: blob }); return 'saved'; } catch (e) {
      const code = (e as { code?: string }).code;
      return code === 'declined' || code === 'rate_limited' ? 'declined' : 'unavailable';
    }
  }
  if (window.top !== window.self && !(globalThis as { claude?: unknown }).claude) return 'unavailable';
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  return 'saved';
}
