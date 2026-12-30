/** Photo reading happens in the browser with Tesseract. The photo is never uploaded. */
export interface Found { grams?: number; karat?: number; amount?: number; rate?: number; start?: string; end?: string }

const num = (s?: string) => (s ? Number(s.replace(/,/g, '')) : NaN);
const MONTHS = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
export function parseDates(text: string): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(/(\d{1,2})[\s./-]+(\d{1,2}|[A-Za-z]{3,9})[\s./,-]+(20\d{2})/g)) {
    const mo = /^\d/.test(m[2]) ? Number(m[2]) : MONTHS.indexOf(m[2].slice(0, 3).toLowerCase()) + 1;
    const d = Number(m[1]);
    if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31) out.push(`${m[3]}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
  }
  return out;
}
export function parse(text: string): Found {
  const f: Found = {};
  const line = (re: RegExp) => text.split('\n').find(l => re.test(l)) ?? '';
  const g = num((line(/net/i).match(/([\d.]+)\s*(?:g|gm|gms|gram|grams)\b/i) ?? text.match(/([\d.]+)\s*(?:gm|gms|gram|grams|g)\b/i))?.[1]);
  if (g > 0 && g < 5000) f.grams = g;
  const k = Number(text.match(/\b(24|22|20|18)\s*(?:k|kt|ct|carat|karat)\b/i)?.[1]);
  if (k) f.karat = k;
  else if (/\b916\b/.test(text)) f.karat = 22;
  else if (/\b750\b/.test(text)) f.karat = 18;
  // The most specific line wins; the original loan amount is only a last resort.
  for (const re of [/payable|amount due|please pay|shortfall/i, /total/i, /loan amount/i]) {
    const a = num(line(re).match(/(\d[\d,]{2,})(?:\.\d+)?(?!\s*%)/)?.[1]);
    if (a > 0) { f.amount = a; break; }
  }
  const r = Number(text.match(/([\d.]+)\s*%/)?.[1]);
  if (r > 0 && r < 60) f.rate = r;
  const s = parseDates(line(/start|loan date|sanction/i))[0], e = parseDates(line(/maturity|due date|on or before|last date/i))[0];
  if (s) f.start = s;
  if (e) f.end = e;
  return f;
}
export async function scan(img: Blob | HTMLCanvasElement, onProgress?: (p: number) => void): Promise<Found> {
  const { createWorker } = await import('tesseract.js');
  const w = await createWorker('eng', 1, { logger: m => { if (m.status === 'recognizing text') onProgress?.(m.progress); } });
  try { return parse((await w.recognize(img)).data.text); } finally { await w.terminate(); }
}

export async function shrink(file: File, max = 420): Promise<string> {
  const b = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(b.width, b.height));
  const c = document.createElement('canvas');
  c.width = b.width * k; c.height = b.height * k;
  c.getContext('2d')!.drawImage(b, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.7);
}

const LINES = ['GOLD LOAN SLIP', 'Example', '', '', 'Net weight: 9.00 gm', 'Purity: 22 K', 'Loan amount: Rs 68,000', 'Interest: 10.30 % a year', 'Total payable at end: Rs 75,000', 'Loan date: 04/05/2026', 'Maturity date: 30/04/2027'];
/** The picture on the landing page that shows how slip reading works. */
export function examplePaper(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 900; c.height = 1080;
  const x = c.getContext('2d')!;
  x.fillStyle = 'white'; x.fillRect(0, 0, 900, 1080);
  x.fillStyle = 'black';
  LINES.forEach((l, i) => { x.font = `${i === 0 ? 'bold 52px' : '40px'} Arial, sans-serif`; x.fillText(l, 70, 120 + i * 82); });
  return c;
}
