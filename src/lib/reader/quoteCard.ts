// Iqtibos kartochkasi (Instagram Story / Telegram uchun 1080x1920 rasm).
// Butunlay foydalanuvchi brauzerida <canvas> da chiziladi — serverga hech qanday yuklama yo'q.

export type QuoteCardInput = {
  quote: string;
  bookTitle: string;
  author?: string | null;
  color?: 'yellow' | 'green' | 'blue' | 'pink' | string;
};

const PALETTES: Record<string, [string, string, string]> = {
  // [fon yuqori, fon past, urg'u]
  yellow: ['#3b2a12', '#14100a', '#f5b942'],
  green: ['#0f3b2e', '#08140f', '#5fd3a5'],
  blue: ['#10304a', '#081420', '#6cc4f5'],
  pink: ['#45172e', '#170910', '#f59ac5'],
};

export const QUOTE_CARD_MAX_CHARS = 420;

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width <= maxWidth || !line) {
      line = test;
    } else {
      lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** Kartochkani chizib PNG Blob qaytaradi. */
export async function renderQuoteCard(input: QuoteCardInput): Promise<Blob> {
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas mavjud emas');
  if (document.fonts?.ready) await document.fonts.ready.catch(() => undefined);

  const [top, bottom, accent] = PALETTES[input.color || 'yellow'] || PALETTES.yellow;
  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, top);
  grad.addColorStop(1, bottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Yumshoq yorug'lik doirasi
  const glow = ctx.createRadialGradient(W * 0.85, H * 0.12, 0, W * 0.85, H * 0.12, 700);
  glow.addColorStop(0, accent + '40');
  glow.addColorStop(1, accent + '00');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  const pad = 110;
  const fontStack = 'Georgia, "Times New Roman", serif';
  const sans = '"Inter", "Helvetica Neue", Arial, sans-serif';

  // Katta qo'shtirnoq
  ctx.fillStyle = accent;
  ctx.font = `bold 300px ${fontStack}`;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('“', pad - 20, 560);

  // Iqtibos matni: uzunligiga qarab shrift o'lchami
  let quote = input.quote.replace(/\s+/g, ' ').trim();
  if (quote.length > QUOTE_CARD_MAX_CHARS) quote = quote.slice(0, QUOTE_CARD_MAX_CHARS).replace(/\s+\S*$/, '') + '…';
  const maxW = W - pad * 2;
  let size = quote.length < 90 ? 76 : quote.length < 180 ? 64 : quote.length < 300 ? 54 : 46;
  let lines: string[] = [];
  for (; size >= 38; size -= 4) {
    ctx.font = `italic ${size}px ${fontStack}`;
    lines = wrapLines(ctx, quote, maxW);
    if (lines.length * size * 1.42 < 880) break;
  }
  const lineH = size * 1.42;
  ctx.fillStyle = '#fbf7ef';
  let y = 640;
  for (const l of lines) {
    ctx.fillText(l, pad, y + size);
    y += lineH;
  }

  // Ajratuvchi chiziq
  y += 70;
  ctx.fillStyle = accent;
  ctx.fillRect(pad, y, 120, 8);

  // Kitob va muallif
  y += 90;
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 50px ${sans}`;
  for (const l of wrapLines(ctx, input.bookTitle, maxW).slice(0, 2)) {
    ctx.fillText(l, pad, y);
    y += 64;
  }
  if (input.author) {
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.font = `40px ${sans}`;
    ctx.fillText(input.author, pad, y + 6);
  }

  // Brend
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.roundRect(pad, H - 230, 84, 84, 22);
  ctx.fill();
  ctx.fillStyle = bottom;
  ctx.font = `bold 52px ${sans}`;
  ctx.fillText('m', pad + 24, H - 172);
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 46px ${sans}`;
  ctx.fillText('manbora.uz', pad + 110, H - 186);
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = `32px ${sans}`;
  ctx.fillText('O‘zbek kitoblarini onlayn o‘qing', pad + 110, H - 140);

  return await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Rasm yaratilmadi'))), 'image/png'),
  );
}

/** Telefonda ulashish oynasini ochadi (Instagram, Telegram), bo'lmasa rasmni yuklab beradi. */
export async function shareQuoteCard(input: QuoteCardInput): Promise<'shared' | 'downloaded'> {
  const blob = await renderQuoteCard(input);
  const file = new File([blob], 'manbora-iqtibos.png', { type: 'image/png' });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.canShare?.({ files: [file] }) && window.matchMedia('(pointer: coarse)').matches) {
    try {
      await nav.share({ files: [file], title: input.bookTitle, text: `«${input.bookTitle}» — manbora.uz` });
      return 'shared';
    } catch (e) {
      if ((e as Error)?.name === 'AbortError') return 'shared';
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'manbora-iqtibos.png';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return 'downloaded';
}
