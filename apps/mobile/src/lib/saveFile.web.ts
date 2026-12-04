// Saves a generated file as a normal browser download.
export type SaveOutcome = 'saved' | 'declined' | 'unavailable';
export async function saveFile(data: Blob | string, filename: string, mime = 'application/json'): Promise<SaveOutcome> {
  const blob = typeof data === 'string' ? new Blob([data], { type: mime }) : data;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  return 'saved';
}
