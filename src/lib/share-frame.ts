// Dessine dans le navigateur le cadre à publier en statut ou sur Facebook.
// Rien n'est envoyé au serveur.
export type FrameContent = {
  tag: string;
  text: string;
  detail?: string;
  author: string;
  initials: string;
  color: string;
  votes?: number;
};

export const FRAME_FORMATS = {
  story: { label: "Statut / story", hint: "WhatsApp, Facebook, Instagram", width: 1080, height: 1920, headerY: 215, cardY: 300, cardHeight: 1210, footerY: 1600 },
  post: { label: "Publication carrée", hint: "Fil Facebook, Instagram", width: 1080, height: 1080, headerY: 88, cardY: 160, cardHeight: 760, footerY: 1000 },
} as const;
export type FrameFormat = keyof typeof FRAME_FORMATS;

export const FRAME_COLORS = [
  { name: "Vert", background: "#1e705c", text: "#ffffff" },
  { name: "Violet", background: "#7654d6", text: "#ffffff" },
  { name: "Jaune", background: "#ffd958", text: "#122f2c" },
  { name: "Nuit", background: "#122f2c", text: "#ffffff" },
] as const;
export type FrameColor = (typeof FRAME_COLORS)[number];

const INK = "#122f2c";
const MUTED = "#566865";
const MARGIN = 70;
const PADDING = 72;
const title = (size: number) => `800 ${size}px Manrope, sans-serif`;
const body = (size: number, weight = 500) => `${weight} ${size}px "DM Sans", sans-serif`;

// Extrait court : s'arrête si possible à la fin d'une phrase.
export function quoteFrom(text: string, max = 230) {
  const flat = text.replace(/[ \t\r\n]+/g, " ").trim();
  if (flat.length <= max) return flat;
  const cut = flat.slice(0, max);
  const sentenceEnd = Math.max(...[". ", "! ", "? "].map((mark) => cut.lastIndexOf(mark)));
  if (sentenceEnd > max * 0.4) return cut.slice(0, sentenceEnd + 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), max * 0.6)).replace(/[\s,;:]+$/, "")}…`;
}

function truncate(context: CanvasRenderingContext2D, text: string, width: number) {
  if (context.measureText(text).width <= width) return text;
  const characters = [...text];
  while (characters.length && context.measureText(`${characters.join("")}…`).width > width) characters.pop();
  return `${characters.join("").trimEnd()}…`;
}

// Coupe aux espaces ordinaires (les insécables restent collés) ; un mot plus large que la ligne est découpé.
function wrap(context: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = [];
  let line = "";
  // Ponctuation française : jamais de « seul en fin de ligne, ni de » : ; ! ? en début de ligne.
  const glued = text.replace(/« /g, "«\u00a0").replace(/ (?=[»:;!?])/g, "\u00a0");
  for (const word of glued.split(" ")) {
    const candidate = line ? `${line} ${word}` : word;
    if (context.measureText(candidate).width <= width) { line = candidate; continue; }
    if (line) lines.push(line);
    line = "";
    for (const character of word) {
      if (line && context.measureText(line + character).width > width) { lines.push(line); line = ""; }
      line += character;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function fit(context: CanvasRenderingContext2D, text: string, width: number, height: number, font: (size: number) => string, max: number, min: number, leading: number) {
  for (let size = max; ; size -= 2) {
    context.font = font(size);
    const lines = wrap(context, text, width);
    const lineHeight = size * leading;
    if (lines.length * lineHeight <= height) return { lines, size, lineHeight };
    if (size > min) continue;
    const kept = lines.slice(0, Math.max(1, Math.floor(height / lineHeight)));
    kept[kept.length - 1] = truncate(context, `${kept[kept.length - 1]} …`, width);
    return { lines: kept, size, lineHeight };
  }
}

function drawLogo(context: CanvasRenderingContext2D, x: number, y: number, circle: string, bars: string) {
  context.fillStyle = circle;
  context.beginPath();
  context.arc(x, y, 42, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = bars;
  for (const [offset, top, height] of [[-21, -14, 28], [-5, -26, 52], [11, -19, 38]]) {
    context.beginPath();
    context.roundRect(x + offset, y + top, 10, height, 5);
    context.fill();
  }
}

export async function renderFrame(content: FrameContent, format: FrameFormat, color: FrameColor, host: string): Promise<Blob> {
  const { width, height, headerY, cardY, cardHeight, footerY } = FRAME_FORMATS[format];
  const sample = `${content.text}${content.detail ?? ""}${content.author}${content.tag}`;
  // Police indisponible (hors ligne) : le dessin continue avec la police du système.
  await Promise.allSettled([title(60), body(34), body(34, 700)].map((font) => document.fonts.load(font, sample)));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d")!;
  context.textBaseline = "middle";

  context.fillStyle = color.background;
  context.fillRect(0, 0, width, height);
  context.strokeStyle = color.text;
  context.globalAlpha = 0.12;
  context.lineWidth = 26;
  for (const radius of [170, 270, 370]) {
    for (const [x, y] of [[width, 0], [0, height]]) {
      context.beginPath();
      context.arc(x, y, radius, 0, Math.PI * 2);
      context.stroke();
    }
  }
  context.globalAlpha = 1;

  drawLogo(context, MARGIN + 42, headerY, color.text, color.background);
  context.fillStyle = color.text;
  context.font = title(46);
  context.fillText("La voix des jeunes", MARGIN + 108, headerY + 2);

  context.fillStyle = "#ffffff";
  context.beginPath();
  context.roundRect(MARGIN, cardY, width - MARGIN * 2, cardHeight, 56);
  context.fill();

  const left = MARGIN + PADDING;
  const inner = width - left * 2;
  const top = cardY + PADDING;
  const authorY = cardY + cardHeight - PADDING - 44;

  context.font = body(28, 700);
  const tag = truncate(context, content.tag, inner - 56);
  context.fillStyle = "#d8f5e6";
  context.beginPath();
  context.roundRect(left, top, context.measureText(tag).width + 56, 58, 29);
  context.fill();
  context.fillStyle = "#155b4c";
  context.fillText(tag, left + 28, top + 30);

  // Texte principal puis, s'il reste de la place, le résumé : centrés ensemble entre l'étiquette et la signature.
  const areaTop = top + 58 + 44;
  const areaHeight = authorY - 44 - 44 - areaTop;
  const main = fit(context, `« ${content.text} »`, inner, areaHeight * (content.detail ? 0.68 : 1), title, format === "story" ? 92 : 76, 34, 1.16);
  const mainHeight = main.lines.length * main.lineHeight;
  const detail = content.detail ? fit(context, content.detail, inner, areaHeight - mainHeight - 36, body, 38, 30, 1.42) : null;
  const blockHeight = mainHeight + (detail ? 36 + detail.lines.length * detail.lineHeight : 0);
  let y = areaTop + (areaHeight - blockHeight) / 2;
  context.fillStyle = INK;
  context.font = title(main.size);
  for (const line of main.lines) { context.fillText(line, left, y + main.lineHeight / 2); y += main.lineHeight; }
  if (detail) {
    y += 36;
    context.fillStyle = MUTED;
    context.font = body(detail.size);
    for (const line of detail.lines) { context.fillText(line, left, y + detail.lineHeight / 2); y += detail.lineHeight; }
  }

  let votesWidth = 0;
  if (content.votes) {
    const votes = `${new Intl.NumberFormat("fr-FR").format(content.votes)} vote${content.votes > 1 ? "s" : ""}`;
    context.font = title(34);
    votesWidth = context.measureText(votes).width + 80;
    const x = width - left - votesWidth;
    context.fillStyle = "#ffd958";
    context.beginPath();
    context.roundRect(x, authorY - 36, votesWidth, 72, 36);
    context.fill();
    context.fillStyle = INK;
    context.beginPath();
    context.moveTo(x + 28, authorY + 8);
    context.lineTo(x + 39, authorY - 11);
    context.lineTo(x + 50, authorY + 8);
    context.fill();
    context.fillText(votes, x + 58, authorY + 2);
    votesWidth += 24;
  }
  context.fillStyle = content.color;
  context.beginPath();
  context.arc(left + 44, authorY, 44, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = INK;
  context.font = title(32);
  context.textAlign = "center";
  context.fillText(content.initials, left + 44, authorY + 2);
  context.textAlign = "left";
  context.font = body(38, 700);
  context.fillText(truncate(context, content.author, inner - 112 - votesWidth), left + 112, authorY + 2);

  context.fillStyle = color.text;
  context.textAlign = "center";
  context.font = body(34, 700);
  context.fillText(`Lis, vote et prends la parole sur ${host}`, width / 2, footerY);

  return new Promise((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Image impossible à créer")), "image/png"));
}
