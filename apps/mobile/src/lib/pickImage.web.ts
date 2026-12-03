// Web image picker: opens the file dialog, downscales to ≤1600 px JPEG so it fits storage and AI limits.
export interface PickedImage { uri: string; base64: string; mediaType: 'image/jpeg'; blob: Blob | null }

function readAsDataUrl(file: Blob): Promise<string> {
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = () => rej(r.error); r.readAsDataURL(file); });
}

export function pickImage(): Promise<PickedImage | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.style.display = 'none';
    document.body.appendChild(input);
    let settled = false;
    const done = (v: PickedImage | null) => { if (!settled) { settled = true; input.remove(); resolve(v); } };
    input.addEventListener('change', async () => {
      const file = input.files?.[0];
      if (!file) return done(null);
      try {
        const src = await readAsDataUrl(file);
        const img = new Image();
        await new Promise((r, j) => { img.onload = r; img.onerror = j; img.src = src; });
        const scale = Math.min(1, 1600 / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale); canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d')!;
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const uri = canvas.toDataURL('image/jpeg', 0.82);
        const blob: Blob | null = await new Promise((r) => canvas.toBlob((b) => r(b), 'image/jpeg', 0.82));
        done({ uri, base64: uri.split(',')[1], mediaType: 'image/jpeg', blob });
      } catch { done(null); }
    });
    input.addEventListener('cancel', () => done(null));
    input.click();
  });
}
