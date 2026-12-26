import { dayNumber, monthName, span, weekday } from "./eventTime";
import { saveFile } from "./savePdf";

type Event = { slug: string; title: string; starts_at: string; ends_at: string | null; timezone: string };

/** Breaks text into lines that fit, at most `max` of them. */
const lines = (g: CanvasRenderingContext2D, text: string, width: number, max: number) => {
  const out: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (line && g.measureText(next).width > width) { out.push(line); line = word; } else line = next;
  }
  out.push(line);
  return out.length > max ? [...out.slice(0, max - 1), `${out[max - 1]}…`] : out;
};

/** Saves the ticket as a picture: the QR code with enough around it to know which event it is for. */
export async function saveTicketImage(e: Event, name: string, code: string) {
  const { default: QR } = await import("qrcode");
  const css = getComputedStyle(document.documentElement);
  const sans = css.getPropertyValue("--font-poppins") || "sans-serif";
  const serif = css.getPropertyValue("--font-playfair") || "serif";
  const [ink, muted, pink] = ["--ink", "--muted", "--pink"].map((v) => css.getPropertyValue(v).trim());
  const c = Object.assign(document.createElement("canvas"), { width: 1080, height: 1620 });
  const g = c.getContext("2d")!;
  g.fillStyle = "white"; g.fillRect(0, 0, 1080, 1620);
  g.fillStyle = pink; g.fillRect(0, 0, 1080, 28);
  g.fillStyle = ink;
  g.font = `italic 500 220px ${serif}`;
  const day = dayNumber(e.starts_at, e.timezone);
  g.fillText(day, 80, 270);
  const x = 80 + g.measureText(day).width + 36;
  g.font = `600 44px ${sans}`; g.fillText(monthName(e.starts_at, e.timezone), x, 214);
  g.fillStyle = muted; g.font = `400 40px ${sans}`; g.fillText(`${weekday(e.starts_at, e.timezone)}, ${span(e)}`, x, 268, 1000 - x);
  g.fillStyle = ink; g.font = `600 60px ${sans}`;
  lines(g, e.title, 920, 2).forEach((l, i) => g.fillText(l, 80, 390 + i * 72, 920));
  const qr = document.createElement("canvas");
  await QR.toCanvas(qr, code, { width: 800, margin: 1, errorCorrectionLevel: "M" });
  g.drawImage(qr, 140, 520, 800, 800);
  g.textAlign = "center";
  g.font = `600 52px ${sans}`; g.fillText(name, 540, 1420, 920);
  g.fillStyle = muted; g.font = "400 44px monospace"; g.fillText(code.split("").join(" "), 540, 1500, 920);
  const blob = await new Promise<Blob | null>((done) => c.toBlob(done, "image/png"));
  if (!blob) throw new Error("no image");
  saveFile(blob, `${e.slug}-ticket.png`);
}
