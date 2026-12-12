/**
 * Saving and printing. On a normal website this uses <a download> and window.print().
 * Inside a claude.ai preview those are blocked, so the preview's `downloads` API is used.
 */
type Saver = { save(r: { filename: string; data: Blob }): Promise<unknown> };
const host = (window as unknown as { claude?: { use(n: string): Promise<Saver | null> } }).claude;

export const canPrint = !host;

export async function saveFile(filename: string, data: Blob): Promise<boolean> {
  try {
    if (host) {
      const d = await host.use('downloads');
      if (!d) return false;
      await d.save({ filename, data });
      return true;
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(data);
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    return true;
  } catch {
    return false;
  }
}

export function toCsv(rows: (string | number)[][]): Blob {
  const cell = (v: string | number) => {
    let s = String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // stop spreadsheet formula injection
    return `"${s.replace(/"/g, '""')}"`;
  };
  return new Blob(['﻿' + rows.map((r) => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
}

/** Downscale an uploaded photo so it fits comfortably in localStorage. */
export function resizeImage(file: File, max = 320): Promise<string> {
  return new Promise((resolve, reject) => {
    try {
      if (!file || !file.type.startsWith('image/')) {
        reject(new Error('A valid image file is required.'));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(reader.error ?? new Error('Could not read image file.'));
      reader.onload = () => {
        const source = typeof reader.result === 'string' ? reader.result : '';
        if (!source) {
          reject(new Error('Image file did not produce readable data.'));
          return;
        }
        const img = new Image();
        img.onerror = () => reject(new Error('Image could not be decoded.'));
        img.onload = () => {
          try {
            if (!img.naturalWidth || !img.naturalHeight) throw new Error('Image has invalid dimensions.');
            const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
            const canvasElement = document.createElement('canvas');
            canvasElement.width = Math.max(1, Math.round(img.naturalWidth * scale));
            canvasElement.height = Math.max(1, Math.round(img.naturalHeight * scale));
            const context = canvasElement.getContext('2d');
            if (!context) throw new Error('Canvas is not available in this browser.');
            context.drawImage(img, 0, 0, canvasElement.width, canvasElement.height);
            resolve(canvasElement.toDataURL('image/jpeg', 0.82));
          } catch (error) {
            reject(error);
          }
        };
        img.src = source;
      };
      reader.readAsDataURL(file);
    } catch (error) {
      reject(error);
    }
  });
}

/** Parse standard CSV (quoted commas, escaped quotes, CRLF and quoted newlines). */
export function parseCsv(input: string): string[][] {
  const source = input.replace(/^\\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  let afterQuote = false;

  const pushField = () => { row.push(field); field = ''; afterQuote = false; };
  const pushRow = () => {
    pushField();
    if (row.some((cell) => cell.trim() !== '')) rows.push(row);
    row = [];
  };

  for (let i = 0; i < source.length; i++) {
    const char = source[i];
    if (quoted) {
      if (char === '"' && source[i + 1] === '"') { field += '"'; i++; }
      else if (char === '"') { quoted = false; afterQuote = true; }
      else field += char;
      continue;
    }
    if (afterQuote) {
      if (char === ',') pushField();
      else if (char === '\\n' || char === '\\r') {
        if (char === '\\r' && source[i + 1] === '\\n') i++;
        pushRow();
      } else if (!/\\s/.test(char)) {
        throw new Error('Malformed CSV: unexpected character after a quoted field.');
      }
      continue;
    }
    if (char === '"' && field.trim() === '') { field = ''; quoted = true; }
    else if (char === ',') pushField();
    else if (char === '\\n' || char === '\\r') {
      if (char === '\\r' && source[i + 1] === '\\n') i++;
      pushRow();
    } else field += char;
  }
  if (quoted) throw new Error('Malformed CSV: missing closing quote.');
  if (field !== '' || row.length || afterQuote) {
    pushField();
    if (row.some((cell) => cell.trim() !== '')) rows.push(row);
  }
  return rows;
}

/* ------------------------------ PNG rendering ----------------------------- */

const FONT = '"Plus Jakarta Sans", "Hind Siliguri", "Noto Sans Bengali", sans-serif';
const INK = '#10231c', GREEN = '#0b6b50', MUTED = '#5a6b64', GOLD = '#a87912';

function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d')!;
  g.fillStyle = '#fff';
  g.fillRect(0, 0, w, h);
  const text = (s: string, x: number, y: number, size: number, o: { w?: number; color?: string; align?: CanvasTextAlign; max?: number } = {}) => {
    g.font = `${o.w ?? 400} ${size}px ${FONT}`;
    g.fillStyle = o.color ?? INK;
    g.textAlign = o.align ?? 'left';
    g.fillText(s, x, y, o.max);
  };
  const blob = () => new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej()), 'image/png'));
  return { c, g, text, blob };
}

const loadImg = (src: string) => new Promise<HTMLImageElement | null>((res) => {
  if (!src) return res(null);
  const i = new Image();
  i.onload = () => res(i);
  i.onerror = () => res(null);
  i.src = src;
});

export interface AdmitDoc { title: string; heading: string; roll: string; photo: string; rows: [string, string][]; notesTitle: string; notes: string[] }

export async function admitPng(d: AdmitDoc): Promise<Blob> {
  await document.fonts?.ready;
  const W = 1240;
  const H = 620 + d.rows.length * 58 + d.notes.length * 46;
  const { g, text, blob } = canvas(W, H);
  g.fillStyle = GREEN; g.fillRect(0, 0, W, 190);
  text('Feni Youth Club (FYC)', 60, 82, 46, { w: 800, color: '#fff' });
  text(d.heading, 60, 138, 30, { color: '#d9f0e7' });
  text(d.roll, W - 60, 110, 40, { w: 800, color: '#fff', align: 'right' });
  text(d.title, 60, 260, 36, { w: 700, max: W - 340 });
  const img = await loadImg(d.photo);
  g.strokeStyle = '#c9d8d1'; g.lineWidth = 2; g.strokeRect(W - 260, 230, 200, 240);
  if (img) {
    const k = Math.max(200 / img.width, 240 / img.height);
    const sw = 200 / k, sh = 240 / k;
    g.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, W - 260, 230, 200, 240);
  } else text('Photo', W - 160, 355, 24, { color: MUTED, align: 'center' });
  let y = 330;
  for (const [k, v] of d.rows) {
    text(k, 60, y, 25, { color: MUTED });
    text(v, 340, y, 27, { w: 600, max: y < 510 ? 600 : W - 400 });
    y += 58;
  }
  y += 30;
  text(d.notesTitle, 60, y, 28, { w: 700, color: GREEN });
  for (const n of d.notes) { y += 46; text(`•  ${n}`, 60, y, 23, { max: W - 120 }); }
  text('_______________________', W - 60, H - 70, 24, { align: 'right', color: MUTED });
  text('Controller of Examinations', W - 60, H - 36, 22, { align: 'right', color: MUTED });
  return blob();
}

export interface CertDoc { heading: string; intro: string; name: string; body: string[]; code: string; codeLabel: string; date: string }

export async function certificatePng(d: CertDoc): Promise<Blob> {
  await document.fonts?.ready;
  const W = 1600, H = 1130;
  const { g, text, blob } = canvas(W, H);
  g.fillStyle = '#fffdf6'; g.fillRect(0, 0, W, H);
  g.strokeStyle = GREEN; g.lineWidth = 18; g.strokeRect(34, 34, W - 68, H - 68);
  g.strokeStyle = GOLD; g.lineWidth = 3; g.strokeRect(62, 62, W - 124, H - 124);
  const mid = { align: 'center' as const };
  text('FENI YOUTH CLUB', W / 2, 180, 44, { ...mid, w: 800, color: GREEN });
  text(d.heading, W / 2, 300, 66, { ...mid, w: 800 });
  text(d.intro, W / 2, 400, 30, { ...mid, color: MUTED });
  text(d.name, W / 2, 500, 72, { ...mid, w: 700, color: GREEN, max: W - 300 });
  g.strokeStyle = GOLD; g.beginPath(); g.moveTo(400, 535); g.lineTo(1200, 535); g.stroke();
  d.body.forEach((line, i) => text(line, W / 2, 610 + i * 54, 32, { ...mid, max: W - 260 }));
  for (const [x, label] of [[380, 'Exam Controller'], [1220, 'President, FYC']] as const) {
    g.strokeStyle = MUTED; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x - 170, 910); g.lineTo(x + 170, 910); g.stroke();
    text(label, x, 952, 26, { ...mid, color: MUTED });
  }
  text(`${d.codeLabel}: ${d.code}`, W / 2, 1030, 27, { ...mid, w: 700 });
  text(d.date, W / 2, 952, 24, { ...mid, color: MUTED });
  return blob();
}
