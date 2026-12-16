import { NextResponse } from "next/server";

const PALETTES = [
  { bg1: "#0f172a", bg2: "#1e1b4b", accent: "#38bdf8", gold: "#facc15" },
  { bg1: "#181024", bg2: "#3b0764", accent: "#c084fc", gold: "#fde047" },
  { bg1: "#1c0a09", bg2: "#450a0a", accent: "#fb923c", gold: "#facc15" },
  { bg1: "#042f2e", bg2: "#0f172a", accent: "#34d399", gold: "#fef08a" },
];

const DIALOGUES: Record<number, [string, string, string]> = {
  1: [
    "Bu kuch... nahotki afsonaviy qadimiy uslub uyg'ongan bo'lsa?!",
    "Endi ortga yo'l yo'q. Men bu sinovdan albatta o'taman!",
    "Shuv-v-v!!",
  ],
  2: [
    "To'xta! Oldindagi eshik ortida juda kuchli aura sezilyapti...",
    "Xavotir olma, menda eng kutilmagan reja bor!",
    "Krax-x!!",
  ],
  3: [
    "Haha, sen rostdan ham meni shunchaki to'xtata olaman deb o'yladingmi?",
    "Yaxshilab qara — haqiqiy jang endi boshlanmoqda!",
    "Bum-m-m!!",
  ],
  4: [
    "Ajoyib! Yangi daraja ochildi va keyingi bobda katta sir oshkor bo'ladi...",
    "Keyingi bobda davomi — MANGABOOK bilan birga qoling!",
    "Davomi bor...",
  ],
};

function escapeXml(str: string) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string; chapter: string; page: string }> }
) {
  const { slug, chapter, page } = await context.params;
  const chNum = Number(chapter) || 1;
  const pNum = Math.min(4, Math.max(1, Number(page) || 1));

  let hash = 0;
  for (let i = 0; i < slug.length; i++) hash = (hash * 31 + slug.charCodeAt(i)) % 1000;
  const pal = PALETTES[(hash + chNum + pNum) % PALETTES.length];
  const [line1, line2, sfx] = DIALOGUES[pNum] || DIALOGUES[1];

  const titleClean = escapeXml(
    slug
      .split("-")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ")
  );

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1160">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${pal.bg1}"/>
      <stop offset="100%" stop-color="${pal.bg2}"/>
    </linearGradient>
    <radialGradient id="aura" cx="50%" cy="48%" r="45%">
      <stop offset="0%" stop-color="${pal.accent}" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="${pal.bg1}" stop-opacity="0"/>
    </radialGradient>
  </defs>

  <rect width="800" height="1160" fill="#090d16"/>

  <!-- Top Webtoon Panel 1 -->
  <g transform="translate(28, 24)">
    <rect width="744" height="470" rx="8" fill="url(#bg)" stroke="#334155" stroke-width="4"/>
    <circle cx="372" cy="245" r="210" fill="url(#aura)"/>
    <!-- Action speed lines -->
    <g stroke="${pal.accent}" stroke-opacity="0.28" stroke-width="3">
      <line x1="0" y1="30" x2="220" y2="200"/>
      <line x1="744" y1="40" x2="520" y2="210"/>
      <line x1="0" y1="430" x2="210" y2="270"/>
      <line x1="744" y1="420" x2="530" y2="265"/>
      <line x1="372" y1="0" x2="372" y2="120"/>
    </g>
    <!-- Dramatic warrior silhouette -->
    <path d="M250 470 L300 260 L372 225 L444 260 L494 470 Z" fill="#0b1120" stroke="${pal.accent}" stroke-width="3"/>
    <circle cx="372" cy="182" r="46" fill="#0f172a" stroke="${pal.gold}" stroke-width="2.5"/>
    <polygon points="348,182 366,188 352,194" fill="${pal.gold}"/>
    <polygon points="396,182 378,188 392,194" fill="${pal.gold}"/>
    <!-- Energy slash -->
    <path d="M120 350 Q372 160 635 285" fill="none" stroke="${pal.gold}" stroke-width="8" stroke-linecap="round" opacity="0.85"/>
    <path d="M150 375 Q372 195 605 305" fill="none" stroke="${pal.accent}" stroke-width="4" stroke-linecap="round" opacity="0.9"/>

    <!-- Chapter tag -->
    <rect x="20" y="18" width="290" height="36" rx="18" fill="#090d16" fill-opacity="0.85" stroke="${pal.gold}" stroke-width="1.5"/>
    <text x="36" y="42" fill="${pal.gold}" font-family="Segoe UI, Arial, sans-serif" font-size="16" font-weight="700">${titleClean} • ${chNum}-bob</text>

    <!-- Speech Bubble 1 -->
    <rect x="44" y="72" width="470" height="74" rx="22" fill="#ffffff" stroke="#0f172a" stroke-width="4"/>
    <polygon points="240,146 270,146 250,174" fill="#ffffff" stroke="#0f172a" stroke-width="3"/>
    <text x="68" y="104" fill="#0f172a" font-family="Segoe UI, Arial, sans-serif" font-size="18" font-weight="700">${escapeXml(line1.slice(0, 42))}</text>
    <text x="68" y="130" fill="#0f172a" font-family="Segoe UI, Arial, sans-serif" font-size="18" font-weight="700">${escapeXml(line1.slice(42))}</text>

    <!-- SFX text -->
    <text x="530" y="425" fill="${pal.gold}" font-family="Impact, Segoe UI, sans-serif" font-size="44" font-style="italic" stroke="#090d16" stroke-width="6" paint-order="stroke">${escapeXml(sfx)}</text>
  </g>

  <!-- Bottom Webtoon Panel 2 -->
  <g transform="translate(28, 520)">
    <rect width="744" height="585" rx="8" fill="url(#bg)" stroke="#334155" stroke-width="4"/>
    <!-- Diagonal manga split -->
    <polygon points="0,0 744,0 744,240 0,310" fill="#0b1222" opacity="0.65"/>
    <line x1="0" y1="310" x2="744" y2="240" stroke="${pal.accent}" stroke-width="5"/>

    <!-- Moon / Magic orb -->
    <circle cx="600" cy="120" r="68" fill="${pal.gold}" opacity="0.18"/>
    <circle cx="600" cy="120" r="46" fill="none" stroke="${pal.gold}" stroke-width="3" stroke-dasharray="10 6"/>

    <!-- Speech Bubble 2 -->
    <rect x="210" y="340" width="490" height="84" rx="24" fill="#ffffff" stroke="#0f172a" stroke-width="4"/>
    <text x="236" y="376" fill="#0f172a" font-family="Segoe UI, Arial, sans-serif" font-size="19" font-weight="700">${escapeXml(line2.slice(0, 42))}</text>
    <text x="236" y="404" fill="#0f172a" font-family="Segoe UI, Arial, sans-serif" font-size="19" font-weight="700">${escapeXml(line2.slice(42))}</text>

    <!-- Demo watermark banner at bottom -->
    <rect x="20" y="518" width="704" height="46" rx="10" fill="#090d16" fill-opacity="0.88" stroke="#1e293b" stroke-width="2"/>
    <text x="42" y="547" fill="#94a3b8" font-family="Segoe UI, Arial, sans-serif" font-size="15" font-weight="600">MANGABOOK — Demo sahifa ${pNum} / 4 (Admin paneldan haqiqiy rasmlarni yuklashingiz mumkin)</text>
  </g>
</svg>`;

  return new NextResponse(svg, {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
