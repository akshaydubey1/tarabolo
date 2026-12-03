// Web PDF: render each A4 page (HTML) to a JPEG, wrap the images in a small PDF, then save it.
// Rendering through the browser keeps Hindi (Devanagari) shaping correct.
import { toJpeg } from 'html-to-image';
import type { KundliReport } from './report';

export async function renderPages(r: KundliReport): Promise<string[]> {
  const host = document.createElement('div');
  host.style.cssText = 'position:fixed;left:-12000px;top:0;width:794px;pointer-events:none;';
  host.innerHTML = `<style>${r.css}</style>${r.pages.join('')}`;
  document.body.appendChild(host);
  try {
    const out: string[] = [];
    for (const el of Array.from(host.querySelectorAll<HTMLElement>('.page'))) {
      out.push(await toJpeg(el, { quality: 0.9, pixelRatio: 2, backgroundColor: '#ffffff', width: 794, height: 1123, skipFonts: true, cacheBust: false }));
    }
    return out;
  } finally {
    host.remove();
  }
}

function b64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/** Minimal PDF 1.4 writer: one full-bleed JPEG per A4 page. */
export function jpegsToPdf(jpegDataUrls: string[], title: string, pxW = 1588, pxH = 2246): Blob {
  const enc = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [];
  let pos = 0;
  const push = (b: Uint8Array | string) => { const u = typeof b === 'string' ? enc.encode(b) : b; chunks.push(u); pos += u.length; };
  const n = jpegDataUrls.length;
  // object numbers: 1 catalog, 2 pages, 3 info, then per page i: page=4+3i, content=5+3i, image=6+3i
  const obj = (num: number, body: () => void) => { offsets[num] = pos; push(`${num} 0 obj\n`); body(); push('\nendobj\n'); };
  push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  const kids = Array.from({ length: n }, (_, i) => `${4 + 3 * i} 0 R`).join(' ');
  obj(1, () => push('<< /Type /Catalog /Pages 2 0 R >>'));
  obj(2, () => push(`<< /Type /Pages /Kids [${kids}] /Count ${n} >>`));
  const safeTitle = title.replace(/[^\x20-\x7E]/g, '').replace(/[()\\]/g, '');
  obj(3, () => push(`<< /Title (${safeTitle}) /Producer (Tara Bolo) >>`));
  const W = 595.28, H = 841.89;
  jpegDataUrls.forEach((url, i) => {
    const p = 4 + 3 * i;
    obj(p, () => push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /Im${i} ${p + 2} 0 R >> >> /Contents ${p + 1} 0 R >>`));
    const content = `q ${W} 0 0 ${H} 0 0 cm /Im${i} Do Q`;
    obj(p + 1, () => push(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`));
    const img = b64ToBytes(url.split(',')[1]);
    obj(p + 2, () => {
      push(`<< /Type /XObject /Subtype /Image /Width ${pxW} /Height ${pxH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${img.length} >>\nstream\n`);
      push(img);
      push('\nendstream');
    });
  });
  const total = 4 + 3 * n;
  const xref = pos;
  push(`xref\n0 ${total}\n0000000000 65535 f \n`);
  for (let k = 1; k < total; k++) push(`${String(offsets[k]).padStart(10, '0')} 00000 n \n`);
  push(`trailer\n<< /Size ${total} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(chunks as BlobPart[], { type: 'application/pdf' });
}

import { saveFile, SaveOutcome } from './saveFile';
export type { SaveOutcome };
export const savePdf = (blob: Blob, filename: string) => saveFile(blob, filename, 'application/pdf');

/** Preview images plus a save function. */
export async function exportReport(r: KundliReport): Promise<{ previews: string[]; save: () => Promise<SaveOutcome> }> {
  const pages = await renderPages(r);
  const blob = jpegsToPdf(pages, r.title);
  return { previews: pages, save: () => savePdf(blob, r.filename) };
}
