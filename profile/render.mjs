import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import * as simpleIcons from "simple-icons";
import subsetFont from "subset-font";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const configPath = path.join(__dirname, "config.json");
const dataPath = path.join(__dirname, "data", "github.json");
const avatarPath = path.join(__dirname, "avatar.jpg");
const fontPath = path.join(__dirname, "fonts", "JetBrainsMono.ttf");
const cardsDir = path.join(__dirname, "cards");

const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
const fontBuffer = fs.readFileSync(fontPath);

// Exact palette from guide
const THEMES = {
  light: {
    name: "light",
    card: "#FBF3EC",
    border: "#EAD3CC",
    text: "#1E0B0C",
    muted: "#7A5E5A",
    tileBg: "#F5E9E3",
    badgeBg: "#F2DFD9",
    squares: ["#F1E2DD", "#F7C6BF", "#F08A80", "#E1141A", "#9A0B10"],
    // 7 shades for portrait: 0 = empty bg, 1..6 = light skin -> dark hair/glasses
    portrait: ["#F1E2DD", "#F5B8AE", "#F08A80", "#E84B47", "#D9141A", "#A80B10", "#6B0509"],
    langColors: ["#9A0B10", "#E1141A", "#F08A80", "#C06C65", "#D9AFA7", "#7A5E5A"],
    streakGlow: "#9A0B10",
    sweepColor: "#FFFFFF",
  },
  dark: {
    name: "dark",
    card: "#140A0B",
    border: "#2E1A1C",
    text: "#FBF3EC",
    muted: "#A98F8B",
    tileBg: "#1D0E10",
    badgeBg: "#281315",
    squares: ["#24100F", "#5A0D12", "#9A1218", "#E1141A", "#FF5A5E"],
    // 7 shades for portrait (flipped for dark mode): 0 = empty bg, 1..6 = dark shadows -> bright skin
    portrait: ["#24100F", "#4D0B10", "#761016", "#A6131A", "#D6171E", "#F04347", "#FF8588"],
    langColors: ["#FF5A5E", "#E1141A", "#9A1218", "#C77875", "#5A0D12", "#7A5E5A"],
    streakGlow: "#FF5A5E",
    sweepColor: "#FF9B9E",
  },
};

// 5x7 Pixel font for header name (uppercase A-Z, 0-9, space)
const PIXEL_FONT = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01110"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
  J: ["00111", "00010", "00010", "00010", "10010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
};

// Custom SVG paths (24x24 viewBox) for icons missing from simple-icons
const CUSTOM_ICONS = {
  customJava:
    "M8.9 1.2c1.3 1.7.3 3-.6 4-.6.7-.5 1.4.2 2.2-.2-1 .3-1.6.9-2.3 1-1.2 1.2-2.6-.5-3.9zM12.4.4c1.6 2 .4 3.6-.7 4.8-.8.8-.7 1.7.2 2.6-.3-1.2.3-1.9 1-2.7 1.2-1.4 1.4-3.1-.5-4.7zM4.3 10.3h13.2c.2 0 .3.1.3.3 0 3.6-1.2 6.6-4.1 7.4H8.1c-2.9-.8-4.1-3.8-4.1-7.4 0-.2.1-.3.3-.3zm14 1.3v1.5c1.6 0 2.6.6 2.6 1.6s-1.1 1.7-2.9 1.8c-.3.6-.7 1.1-1.1 1.5 2.9-.1 5-1.5 5-3.3 0-1.7-1.5-2.9-3.6-3.1zM3.1 19.4h15.6c-.5 1.5-3.3 2.6-7.8 2.6s-7.3-1.1-7.8-2.6z",
  customLinkedin:
    "M4.98 3.5C4.98 4.88 3.87 6 2.5 6S0 4.88 0 3.5 1.12 1 2.5 1s2.48 1.12 2.48 2.5zM.5 8h4V23h-4V8zm7.5 0h3.8v2.05h.05c.53-1 1.83-2.05 3.77-2.05 4.03 0 4.78 2.65 4.78 6.1V23h-4v-7.8c0-1.86-.03-4.25-2.59-4.25-2.59 0-2.99 2.02-2.99 4.11V23h-4V8z",
  customEmail:
    "M2 4a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V4zm2 .5v.2l8 5.3 8-5.3v-.2H4zm16 2.6l-7.45 4.93a1 1 0 0 1-1.1 0L4 7.1V19.5h16V7.1z",
};

// Stack logo colours: each logo in its own brand colour (simple-icons hex),
// adjusted only when contrast against the tile background is too low.
const BRAND_OVERRIDES = {
  // simple-icons has no Java logo (OpenJDK's Duke is used otherwise); use the Java cup in Java orange.
  customJava: "E76F00",
};

function hexToRgb(hex) {
  const h = hex.replace("#", "");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}
function rgbToHex(rgb) {
  return "#" + rgb.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("").toUpperCase();
}
function relLum(hex) {
  const c = hexToRgb(hex).map((v) => {
    const x = v / 255;
    return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function contrast(a, b) {
  const la = relLum(a);
  const lb = relLum(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
function mix(hex, target, t) {
  const a = hexToRgb(hex);
  const b = hexToRgb(target);
  return rgbToHex(a.map((v, i) => v + (b[i] - v) * t));
}
function brandHex(slug) {
  if (BRAND_OVERRIDES[slug]) return BRAND_OVERRIDES[slug];
  const icon = simpleIcons[slug];
  return icon && icon.hex ? icon.hex : null;
}
// Keep the brand hue; lighten on dark tiles / darken on light tiles until readable.
function stackLogoColor(slug, theme) {
  const hex = brandHex(slug);
  if (!hex) return theme.text;
  let color = "#" + hex.toUpperCase();
  const bg = theme.tileBg;
  // Near-black / near-white brand marks take the theme's text colour, like the guide's example.
  const lum = relLum(color);
  if (theme.name === "dark" && lum < 0.02) return theme.text;
  if (theme.name === "light" && lum > 0.9) return theme.text;
  const target = theme.name === "dark" ? "#FFFFFF" : "#000000";
  const minContrast = 3.0;
  for (let t = 0.05; contrast(color, bg) < minContrast && t <= 1.0001; t += 0.05) {
    color = mix("#" + hex.toUpperCase(), target, t);
  }
  return color;
}

function getIconPath(slug) {
  if (CUSTOM_ICONS[slug]) return CUSTOM_ICONS[slug];
  const icon = simpleIcons[slug];
  if (icon && icon.path) return icon.path;
  // Fallback simple square-grid icon
  return "M3 3h8v8H3V3zm10 0h8v8h-8V3zM3 13h8v8H3v-8zm10 0h8v8h-8v-8z";
}

function esc(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function seededRand(seed) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shortHash(text) {
  return crypto.createHash("sha256").update(text).digest("hex").slice(0, 7);
}

const fontCache = new Map();
async function fontFaceCss(textUsed) {
  const unique = [...new Set([...textUsed, " "])].sort().join("");
  if (fontCache.has(unique)) return fontCache.get(unique);
  const sub = await subsetFont(fontBuffer, unique, { targetFormat: "woff2" });
  const b64 = sub.toString("base64");
  const css = `@font-face{font-family:'JetBrains Mono';src:url(data:font/woff2;base64,${b64}) format('woff2');font-weight:100 800;font-style:normal;}`;
  fontCache.set(unique, css);
  return css;
}

function wrapSvg({ width, height, theme, css, body, title }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}">
  <title>${esc(title)}</title>
  <style>
    ${css}
    text { font-family: 'JetBrains Mono', monospace; }
    @media (prefers-reduced-motion: reduce) {
      * { animation: none !important; transition: none !important; }
    }
  </style>
  <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="16" fill="${theme.card}" stroke="${theme.border}" stroke-width="1"/>
  ${body}
</svg>
`;
}

function sampleBadge(theme, x, y) {
  return `<g transform="translate(${x},${y})">
    <rect x="0" y="0" width="96" height="24" rx="6" fill="${theme.badgeBg}" stroke="${theme.border}" stroke-width="1"/>
    <text x="48" y="16" text-anchor="middle" font-size="11" font-weight="500" fill="${theme.muted}">Sample data</text>
  </g>`;
}

// Build deterministic sample data when profile/data/github.json does not exist
function buildSampleData() {
  const rand = seededRand("hsynpsdmr-sample-2026");
  const weeks = [];
  const endDate = new Date("2026-12-18T00:00:00Z");
  const totalDays = 52 * 7;
  const startDate = new Date(endDate.getTime() - (totalDays - 1) * 86400000);

  let totalContributions = 0;
  for (let w = 0; w < 52; w++) {
    const week = [];
    for (let d = 0; d < 7; d++) {
      const idx = w * 7 + d;
      const dt = new Date(startDate.getTime() + idx * 86400000);
      const iso = dt.toISOString().slice(0, 10);
      let level = 0;
      let count = 0;
      // Create a realistic 24-day longest streak around week 34-37 and a 6-day current streak
      if (idx >= 238 && idx <= 261) {
        level = 2 + Math.floor(rand() * 3);
        count = 3 + Math.floor(rand() * 9);
      } else if (idx >= totalDays - 6) {
        level = 1 + Math.floor(rand() * 3);
        count = 2 + Math.floor(rand() * 6);
      } else {
        const r = rand();
        if (r > 0.42) {
          level = r > 0.9 ? 4 : r > 0.78 ? 3 : r > 0.6 ? 2 : 1;
          count = level * 2 + Math.floor(rand() * 3);
        }
      }
      totalContributions += count;
      week.push({ date: iso, count, level });
    }
    weeks.push(week);
  }

  return {
    isSample: true,
    stats: {
      commits: 642,
      prs: 38,
      issues: 19,
      stars: 24,
      repos: 37,
      followers: 4,
    },
    languages: [
      { name: "Dart", percent: 42 },
      { name: "TypeScript", percent: 24 },
      { name: "C#", percent: 16 },
      { name: "Java", percent: 12 },
      { name: "Other", percent: 6 },
    ],
    calendar: {
      totalContributions,
      weeks,
    },
  };
}

function loadGithubData() {
  if (!fs.existsSync(dataPath)) {
    return buildSampleData();
  }
  const raw = JSON.parse(fs.readFileSync(dataPath, "utf8"));
  return { ...raw, isSample: false };
}

// Compute streaks from 52x7 weeks array
function computeStreaks(weeks) {
  const days = weeks.flat();
  let longest = 0;
  let longestStart = "";
  let longestEnd = "";
  let longestDates = new Set();

  let run = 0;
  let runStart = "";
  let runDates = [];

  for (const day of days) {
    if (day.count > 0) {
      if (run === 0) runStart = day.date;
      run++;
      runDates.push(day.date);
      if (run > longest) {
        longest = run;
        longestStart = runStart;
        longestEnd = day.date;
        longestDates = new Set(runDates);
      }
    } else {
      run = 0;
      runDates = [];
    }
  }

  // Current streak (allowing today to be 0 if yesterday was active)
  let current = 0;
  let currentStart = "";
  let currentEnd = "";
  let i = days.length - 1;
  if (i >= 0 && days[i].count === 0) i--;
  while (i >= 0 && days[i].count > 0) {
    if (current === 0) currentEnd = days[i].date;
    currentStart = days[i].date;
    current++;
    i--;
  }

  return {
    longest,
    longestStart,
    longestEnd,
    longestDates,
    current,
    currentStart,
    currentEnd,
  };
}

function fmtDateShort(iso) {
  if (!iso) return "—";
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const [y, m, d] = iso.split("-").map(Number);
  return `${months[m - 1]} ${d}`;
}

// Read avatar.jpg and produce a 40x40 grid of portrait levels (0 = bg, 1..6 = features)
async function buildPortraitGrid() {
  const { data, info } = await sharp(avatarPath)
    .resize(40, 40, { fit: "cover" })
    .raw()
    .toBuffer({ resolveWithObject: true });

  const ch = info.channels;
  const lums = [];
  const isBg = [];

  for (let i = 0; i < 40 * 40; i++) {
    const r = data[i * ch];
    const g = data[i * ch + 1];
    const b = data[i * ch + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const bg = lum >= 242 && maxC - minC < 18;
    isBg.push(bg);
    lums.push(lum);
  }

  // Compute percentile bounds on foreground pixels for crisp contrast
  const fgLums = lums.filter((_, i) => !isBg[i]).sort((a, b) => a - b);
  const pMin = fgLums[Math.floor(fgLums.length * 0.04)] ?? 20;
  const pMax = fgLums[Math.floor(fgLums.length * 0.96)] ?? 225;
  const span = Math.max(1, pMax - pMin);

  // Blend linear contrast stretch with rank equalization so skin, beard, glasses & hair all stay distinct
  const rankOf = (val) => {
    let lo = 0, hi = fgLums.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (fgLums[mid] < val) lo = mid + 1;
      else hi = mid;
    }
    return fgLums.length > 1 ? lo / (fgLums.length - 1) : 0.5;
  };
  return lums.map((lum, i) => {
    if (isBg[i]) return -1;
    const lin = Math.max(0, Math.min(1, (lum - pMin) / span));
    const eq = rankOf(lum);
    return 0.45 * lin + 0.55 * eq;
  });
}

// 1. HEADER CARD (1280 x 420)
async function renderHeader(theme, portraitNorm) {
  const W = 1280;
  const H = 420;
  const name = (config.headerName || "HUSEYIN").toUpperCase().slice(0, 8);
  const role = config.role;
  const subline = `${config.location}  ·  @${config.username}  ·  ${config.website}`;

  const textUsed = role + subline + "0123456789";
  const fontCss = await fontFaceCss(textUsed);

  // Left: 40x40 portrait grid at x=40, y=40 (cell=7.5, gap=1.0 => pitch=8.5, size=339)
  const pX = 40;
  const pY = 40;
  const pCell = 7.3;
  const pPitch = 8.5;

  let portraitSvg = "";
  for (let row = 0; row < 40; row++) {
    for (let col = 0; col < 40; col++) {
      const norm = portraitNorm[row * 40 + col];
      let shadeIdx = 0;
      if (norm >= 0) {
        if (theme.name === "light") {
          // Darker photo pixel => darker/higher shade index (6), lighter skin => lower shade (1)
          shadeIdx = 1 + Math.min(5, Math.floor((1 - norm) * 6));
        } else {
          // Dark mode flipped: brighter skin => brighter shade (6), dark hair/glasses => lower visible shade (1..2)
          shadeIdx = 1 + Math.min(5, Math.floor(Math.pow(norm, 0.85) * 6));
        }
      }
      const x = (pX + col * pPitch).toFixed(1);
      const y = (pY + row * pPitch).toFixed(1);
      const band = Math.floor((row + col) / 4); // 0..19
      const cls = shadeIdx === 0 ? "p-bg" : `p-fg b${band}`;
      portraitSvg += `<rect class="${cls}" x="${x}" y="${y}" width="${pCell}" height="${pCell}" rx="1.6" fill="${theme.portrait[shadeIdx]}"/>`;
    }
  }

  // Right: 5x7 pixel font on contribution grid
  const letterCols = name.length * 5 + (name.length - 1);
  const padX = 2;
  const padY = 2;
  const cols = letterCols + padX * 2; // 45 for 7 letters
  const rows = 7 + padY * 2; // 11
  const gPitch = Math.floor(810 / cols); // 18 for 45 cols
  const gCell = gPitch - 3; // 15
  const gridW = cols * gPitch - 3;
  const gX = 424 + Math.floor((816 - gridW) / 2);
  const gY = 64;

  // Build bitmap of letters
  const letterMask = Array.from({ length: rows }, () => Array(cols).fill(false));
  for (let li = 0; li < name.length; li++) {
    const glyph = PIXEL_FONT[name[li]] || PIXEL_FONT[" "];
    const colStart = padX + li * 6;
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 5; c++) {
        if (glyph[r][c] === "1") {
          letterMask[padY + r][colStart + c] = true;
        }
      }
    }
  }

  const rand = seededRand("header-grid-" + name);
  let nameGridSvg = "";
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = gX + c * gPitch;
      const y = gY + r * gPitch;
      const isLetter = letterMask[r][c];
      const bgLvl = rand() > 0.72 ? (rand() > 0.75 ? 2 : 1) : 0;
      const bgFill = theme.squares[bgLvl];
      if (isLetter) {
        const colGroup = Math.min(22, Math.floor((c / cols) * 23));
        // Base random square + animated lit letter square on top
        nameGridSvg += `<rect x="${x}" y="${y}" width="${gCell}" height="${gCell}" rx="3" fill="${bgFill}"/>`;
        nameGridSvg += `<rect class="nm n${colGroup}" x="${x}" y="${y}" width="${gCell}" height="${gCell}" rx="3" fill="${theme.squares[4]}"/>`;
      } else {
        nameGridSvg += `<rect class="ng" x="${x}" y="${y}" width="${gCell}" height="${gCell}" rx="3" fill="${bgFill}" opacity="0.65"/>`;
      }
    }
  }

  // Soft light sweep over name grid
  const sweepId = `sweep-${theme.name}`;
  const clipId = `name-clip-${theme.name}`;
  const gridH = rows * gPitch - 3;

  let bandCss = "";
  for (let b = 0; b < 20; b++) {
    bandCss += `.b${b}{animation-delay:${(b * 0.08).toFixed(2)}s;}`;
  }
  let colCss = "";
  for (let c = 0; c < 23; c++) {
    colCss += `.n${c}{animation-delay:${(0.45 + c * 0.065).toFixed(2)}s;}`;
  }

  const css = `${fontCss}
    @keyframes popIn {
      0%, 2% { opacity: 0; }
      10%, 84% { opacity: 1; }
      92%, 100% { opacity: 0; }
    }
    @keyframes nameLight {
      0%, 4% { opacity: 0; }
      12%, 84% { opacity: 1; }
      92%, 100% { opacity: 0; }
    }
    @keyframes sweepMove {
      0%, 20% { transform: translateX(-${gridW + 180}px); opacity: 0; }
      24% { opacity: 0.45; }
      38% { transform: translateX(${gridW + 180}px); opacity: 0; }
      100% { transform: translateX(${gridW + 180}px); opacity: 0; }
    }
    @keyframes fadeText {
      0%, 10% { opacity: 0; }
      20%, 84% { opacity: 1; }
      92%, 100% { opacity: 0; }
    }
    .p-fg { animation: popIn 12s ease-in-out infinite backwards; }
    .nm { animation: nameLight 12s ease-in-out infinite backwards; }
    .sweep-bar { animation: sweepMove 12s ease-in-out infinite backwards; }
    .meta-t { animation: fadeText 12s ease-in-out infinite backwards; }
    ${bandCss}
    ${colCss}
  `;

  const body = `
    <defs>
      <linearGradient id="${sweepId}" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="${theme.sweepColor}" stop-opacity="0"/>
        <stop offset="50%" stop-color="${theme.sweepColor}" stop-opacity="0.55"/>
        <stop offset="100%" stop-color="${theme.sweepColor}" stop-opacity="0"/>
      </linearGradient>
      <clipPath id="${clipId}">
        <rect x="${gX}" y="${gY}" width="${gridW}" height="${gridH}" rx="4"/>
      </clipPath>
    </defs>
    <!-- Portrait frame -->
    <rect x="30" y="30" width="360" height="360" rx="12" fill="${theme.tileBg}" stroke="${theme.border}" stroke-width="1"/>
    <g>${portraitSvg}</g>

    <!-- Name pixel grid -->
    <g>${nameGridSvg}</g>
    <g clip-path="url(#${clipId})">
      <rect class="sweep-bar" x="${gX}" y="${gY}" width="160" height="${gridH}" fill="url(#${sweepId})" opacity="0"/>
    </g>

    <!-- Role & location -->
    <g class="meta-t">
      <text x="${gX}" y="314" font-size="22" font-weight="600" fill="${theme.text}">${esc(role)}</text>
      <rect x="${gX}" y="343" width="10" height="10" rx="2" fill="${theme.squares[3]}"/>
      <text x="${gX + 20}" y="353" font-size="16" font-weight="400" fill="${theme.muted}">${esc(subline)}</text>
    </g>
  `;

  return wrapSvg({
    width: W,
    height: H,
    theme,
    css,
    body,
    title: `${config.fullName} — GitHub Profile Header`,
  });
}

// 2. ABOUT CARD (1280 x 308) — git log --graph
async function renderAbout(theme) {
  const W = 1280;
  const H = 308;
  const commits = config.about.map((item) => ({
    ...item,
    hash: shortHash(item.message + item.date),
  }));

  const headerCmd = "$ git log --graph --oneline";
  const branchTag = "(HEAD -> main)";
  let textUsed = headerCmd + branchTag + "ABOUT";
  for (const c of commits) textUsed += c.hash + c.message + c.date;
  const fontCss = await fontFaceCss(textUsed);

  const startY = 104;
  const rowGap = 52;
  const lineX = 56;
  const lineH = (commits.length - 1) * rowGap;

  let rowsSvg = "";
  commits.forEach((c, idx) => {
    const y = startY + idx * rowGap;
    const isHead = idx === 0;
    const nodeFill = isHead ? theme.squares[4] : theme.squares[3];
    const msgX = isHead ? 336 : 186;
    rowsSvg += `
      <g class="c-row r${idx}">
        <rect x="${lineX - 7}" y="${y - 7}" width="14" height="14" rx="3" fill="${nodeFill}" stroke="${theme.card}" stroke-width="2"/>
        <text x="86" y="${y + 5}" font-size="16" font-weight="600" fill="${theme.squares[3]}">${esc(c.hash)}</text>
        ${
          isHead
            ? `<rect x="174" y="${y - 13}" width="148" height="24" rx="6" fill="${theme.badgeBg}" stroke="${theme.border}" stroke-width="1"/>
               <text x="248" y="${y + 4}" text-anchor="middle" font-size="13" font-weight="600" fill="${theme.squares[4]}">${esc(branchTag)}</text>`
            : ""
        }
        <text x="${msgX}" y="${y + 5}" font-size="17" font-weight="400" fill="${theme.text}">${esc(c.message)}</text>
        <text x="1236" y="${y + 5}" text-anchor="end" font-size="15" font-weight="500" fill="${theme.muted}">${esc(c.date)}</text>
      </g>
    `;
  });

  const css = `${fontCss}
    @keyframes drawLine {
      0%, 2% { stroke-dashoffset: ${lineH}; opacity: 0; }
      4% { opacity: 1; }
      22%, 85% { stroke-dashoffset: 0; opacity: 1; }
      93%, 100% { stroke-dashoffset: ${lineH}; opacity: 0; }
    }
    @keyframes commitIn {
      0%, 3% { opacity: 0; transform: translateX(-8px); }
      11%, 85% { opacity: 1; transform: translateX(0); }
      93%, 100% { opacity: 0; transform: translateX(-8px); }
    }
    .branch-line {
      stroke-dasharray: ${lineH};
      stroke-dashoffset: 0;
      animation: drawLine 12s ease-in-out infinite backwards;
    }
    .c-row { animation: commitIn 12s ease-in-out infinite backwards; }
    .r0 { animation-delay: 0.1s; }
    .r1 { animation-delay: 0.45s; }
    .r2 { animation-delay: 0.8s; }
    .r3 { animation-delay: 1.15s; }
  `;

  const body = `
    <rect x="36" y="28" width="12" height="12" rx="2.5" fill="${theme.squares[3]}"/>
    <text x="58" y="39" font-size="14" font-weight="700" letter-spacing="1.5" fill="${theme.muted}">ABOUT</text>
    <text x="1236" y="39" text-anchor="end" font-size="14" font-weight="500" fill="${theme.muted}">${esc(headerCmd)}</text>
    <line x1="36" y1="60" x2="1244" y2="60" stroke="${theme.border}" stroke-width="1"/>
    <line class="branch-line" x1="${lineX}" y1="${startY}" x2="${lineX}" y2="${startY + lineH}" stroke="${theme.squares[2]}" stroke-width="3" stroke-linecap="round"/>
    ${rowsSvg}
  `;

  return wrapSvg({ width: W, height: H, theme, css, body, title: "About Hüseyin — git log" });
}

// 3. STACK CARD (1280 x 340) — 8 square tiles per row, 2 rows
async function renderStack(theme) {
  const W = 1280;
  const H = 340;
  const tools = config.stack.slice(0, 16);
  const subLabel = `${tools.length} tools`;
  const textUsed = "STACK" + subLabel + tools.map((t) => t.name).join("");
  const fontCss = await fontFaceCss(textUsed);

  const cols = 8;
  const tileW = 138;
  const tileH = 108;
  const gapX = 14;
  const gapY = 16;
  const totalW = cols * tileW + (cols - 1) * gapX; // 1202
  const startX = Math.floor((W - totalW) / 2); // 39
  const startY = 82;

  let tilesSvg = "";
  let delayCss = "";
  tools.forEach((tool, i) => {
    const row = Math.floor(i / cols);
    const col = i % cols;
    const x = startX + col * (tileW + gapX);
    const y = startY + row * (tileH + gapY);
    const cx = x + tileW / 2;
    const cy = y + tileH / 2;
    const iconPath = getIconPath(tool.slug);
    const iconSize = 34;
    const iconX = x + (tileW - iconSize) / 2;
    const iconY = y + 20;

    delayCss += `.t${i}{animation-delay:${(i * 0.09).toFixed(2)}s;}`;
    tilesSvg += `
      <g class="tile t${i}" style="transform-origin:${cx}px ${cy}px">
        <rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="12" fill="${theme.tileBg}" stroke="${theme.border}" stroke-width="1"/>
        <rect x="${x + 10}" y="${y + 10}" width="6" height="6" rx="1.5" fill="${theme.squares[3]}" opacity="0.7"/>
        <g transform="translate(${iconX},${iconY}) scale(${(iconSize / 24).toFixed(3)})">
          <path d="${iconPath}" fill="${stackLogoColor(tool.slug, theme)}"/>
        </g>
        <text x="${cx}" y="${y + 84}" text-anchor="middle" font-size="14" font-weight="500" fill="${theme.text}">${esc(tool.name)}</text>
      </g>
    `;
  });

  const css = `${fontCss}
    @keyframes tileFlip {
      0%, 2% { opacity: 0; transform: scaleX(0.15) scaleY(0.9); }
      10%, 84% { opacity: 1; transform: scaleX(1) scaleY(1); }
      92%, 100% { opacity: 0; transform: scaleX(0.15) scaleY(0.9); }
    }
    .tile { animation: tileFlip 12s ease-in-out infinite backwards; }
    ${delayCss}
  `;

  const body = `
    <rect x="39" y="28" width="12" height="12" rx="2.5" fill="${theme.squares[3]}"/>
    <text x="61" y="39" font-size="14" font-weight="700" letter-spacing="1.5" fill="${theme.muted}">STACK</text>
    <text x="1241" y="39" text-anchor="end" font-size="14" font-weight="500" fill="${theme.muted}">${esc(subLabel)}</text>
    <line x1="39" y1="58" x2="1241" y2="58" stroke="${theme.border}" stroke-width="1"/>
    ${tilesSvg}
  `;

  return wrapSvg({ width: W, height: H, theme, css, body, title: "Tech Stack — 16 tools" });
}

// 4. STATS CARD (630 x 390, half width) — towers of stacked blocks on log scale
async function renderStats(theme, gh) {
  const W = 630;
  const H = 390;
  const items = [
    { label: "Commits", value: gh.stats.commits },
    { label: "PRs", value: gh.stats.prs },
    { label: "Issues", value: gh.stats.issues },
    { label: "Stars", value: gh.stats.stars },
    { label: "Repos", value: gh.stats.repos },
  ];

  const textUsed =
    "STATSSample data" + items.map((i) => i.label + String(i.value)).join("");
  const fontCss = await fontFaceCss(textUsed);

  const maxBlocks = 10;
  const blockW = 62;
  const blockH = 16;
  const blockGap = 5;
  const baseY = 332;
  const colPitch = 112;
  const startX = 60;

  let towersSvg = "";
  let blockCss = "";
  let bIdx = 0;

  items.forEach((item, col) => {
    const cx = startX + col * colPitch + blockW / 2;
    const x = startX + col * colPitch;
    // Log scale so small numbers still show clearly
    const blocks =
      item.value <= 0
        ? 1
        : Math.max(1, Math.min(maxBlocks, Math.round(Math.log10(item.value + 1) * 3.4)));

    // Ghost background slots
    for (let b = 0; b < maxBlocks; b++) {
      const y = baseY - (b + 1) * (blockH + blockGap);
      towersSvg += `<rect x="${x}" y="${y}" width="${blockW}" height="${blockH}" rx="4" fill="${theme.squares[0]}" opacity="0.55"/>`;
    }

    // Active dropping blocks
    for (let b = 0; b < blocks; b++) {
      const y = baseY - (b + 1) * (blockH + blockGap);
      const lvl = 1 + Math.min(3, Math.floor((b / Math.max(1, blocks - 1)) * 3.5));
      const delay = (col * 0.16 + b * 0.08).toFixed(2);
      blockCss += `.sb${bIdx}{animation-delay:${delay}s;}`;
      towersSvg += `<rect class="s-blk sb${bIdx}" x="${x}" y="${y}" width="${blockW}" height="${blockH}" rx="4" fill="${theme.squares[lvl]}"/>`;
      bIdx++;
    }

    const topY = baseY - blocks * (blockH + blockGap) - 10;
    towersSvg += `
      <text class="s-val" x="${cx}" y="${topY}" text-anchor="middle" font-size="18" font-weight="700" fill="${theme.text}">${item.value}</text>
      <text x="${cx}" y="358" text-anchor="middle" font-size="14" font-weight="500" fill="${theme.muted}">${esc(item.label)}</text>
    `;
  });

  const css = `${fontCss}
    @keyframes dropBlock {
      0%, 2% { opacity: 0; transform: translateY(-28px); }
      10%, 84% { opacity: 1; transform: translateY(0); }
      92%, 100% { opacity: 0; transform: translateY(-28px); }
    }
    @keyframes valFade {
      0%, 10% { opacity: 0; }
      18%, 84% { opacity: 1; }
      92%, 100% { opacity: 0; }
    }
    .s-blk { animation: dropBlock 12s ease-out infinite backwards; }
    .s-val { animation: valFade 12s ease-in-out infinite backwards; }
    ${blockCss}
  `;

  const body = `
    <rect x="32" y="28" width="12" height="12" rx="2.5" fill="${theme.squares[3]}"/>
    <text x="54" y="39" font-size="14" font-weight="700" letter-spacing="1.5" fill="${theme.muted}">STATS</text>
    ${gh.isSample ? sampleBadge(theme, W - 128, 22) : ""}
    <line x1="32" y1="58" x2="${W - 32}" y2="58" stroke="${theme.border}" stroke-width="1"/>
    ${towersSvg}
  `;

  return wrapSvg({ width: W, height: H, theme, css, body, title: "GitHub Stats" });
}

// 5. LANGUAGES CARD (630 x 390, half width) — 10x10 grid (1 square = 1%) + legend
async function renderLanguages(theme, gh) {
  const W = 630;
  const H = 390;

  // Normalize to top 5 + Other summing to exactly 100 squares
  const rawLangs = (gh.languages || []).slice(0, 5);
  let assigned = rawLangs.map((l) => ({
    name: l.name,
    count: Math.max(1, Math.round(l.percent)),
  }));
  let sum = assigned.reduce((a, b) => a + b.count, 0);
  if (sum < 100) {
    const other = assigned.find((l) => l.name === "Other");
    if (other) other.count += 100 - sum;
    else assigned.push({ name: "Other", count: 100 - sum });
  } else if (sum > 100 && assigned.length > 0) {
    assigned[0].count = Math.max(1, assigned[0].count - (sum - 100));
  }

  const cells = [];
  assigned.forEach((l, li) => {
    for (let k = 0; k < l.count && cells.length < 100; k++) {
      cells.push(li);
    }
  });
  while (cells.length < 100) cells.push(assigned.length - 1);

  const textUsed =
    "LANGUAGESSample data0123456789%" + assigned.map((l) => l.name).join("");
  const fontCss = await fontFaceCss(textUsed);

  const gX = 36;
  const gY = 86;
  const cellSize = 22;
  const gap = 5;
  const pitch = cellSize + gap; // 27 => 265x265

  let gridSvg = "";
  let cellCss = "";
  for (let i = 0; i < 100; i++) {
    const r = Math.floor(i / 10);
    const c = i % 10;
    const x = gX + c * pitch;
    const y = gY + r * pitch;
    const color = theme.langColors[cells[i] % theme.langColors.length];
    const grp = Math.floor(i / 4); // 25 groups
    gridSvg += `<rect x="${x}" y="${y}" width="${cellSize}" height="${cellSize}" rx="4" fill="${theme.squares[0]}" opacity="0.5"/>`;
    gridSvg += `<rect class="l-sq lg${grp}" x="${x}" y="${y}" width="${cellSize}" height="${cellSize}" rx="4" fill="${color}"/>`;
  }
  for (let g = 0; g < 25; g++) {
    cellCss += `.lg${g}{animation-delay:${(g * 0.08).toFixed(2)}s;}`;
  }

  // Legend on right
  const legX = 338;
  const legStartY = 112;
  const legGap = 44;
  let legendSvg = "";
  assigned.forEach((l, li) => {
    const y = legStartY + li * legGap;
    const color = theme.langColors[li % theme.langColors.length];
    legendSvg += `
      <g class="l-leg">
        <rect x="${legX}" y="${y - 13}" width="16" height="16" rx="4" fill="${color}"/>
        <text x="${legX + 28}" y="${y}" font-size="16" font-weight="500" fill="${theme.text}">${esc(l.name)}</text>
        <text x="${W - 36}" y="${y}" text-anchor="end" font-size="16" font-weight="700" fill="${theme.muted}">${l.count}%</text>
      </g>
    `;
  });

  const css = `${fontCss}
    @keyframes fillSq {
      0%, 2% { opacity: 0; }
      10%, 84% { opacity: 1; }
      92%, 100% { opacity: 0; }
    }
    .l-sq { animation: fillSq 12s ease-in-out infinite backwards; }
    ${cellCss}
  `;

  const body = `
    <rect x="32" y="28" width="12" height="12" rx="2.5" fill="${theme.squares[3]}"/>
    <text x="54" y="39" font-size="14" font-weight="700" letter-spacing="1.5" fill="${theme.muted}">LANGUAGES</text>
    ${gh.isSample ? sampleBadge(theme, W - 128, 22) : ""}
    <line x1="32" y1="58" x2="${W - 32}" y2="58" stroke="${theme.border}" stroke-width="1"/>
    ${gridSvg}
    ${legendSvg}
  `;

  return wrapSvg({ width: W, height: H, theme, css, body, title: "Top Languages" });
}

// 6. STREAK CARD (1280 x 330) — Full year graph + longest streak highlight + stats
async function renderStreak(theme, gh) {
  const W = 1280;
  const H = 330;
  const weeks = (gh.calendar?.weeks || []).slice(-52);
  const streaks = computeStreaks(weeks);
  const totalContrib = gh.calendar?.totalContributions || 0;

  const curRange =
    streaks.current > 0
      ? `${fmtDateShort(streaks.currentStart)} – ${fmtDateShort(streaks.currentEnd)}`
      : "No active streak";
  const longRange =
    streaks.longest > 0
      ? `${fmtDateShort(streaks.longestStart)} – ${fmtDateShort(streaks.longestEnd)}`
      : "—";

  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const textUsed =
    "STREAKSample dataTotal ContributionsCurrent StreakLongest StreakdaysLessMore–—" +
    months.join("") +
    String(totalContrib) +
    String(streaks.current) +
    String(streaks.longest) +
    curRange +
    longRange;
  const fontCss = await fontFaceCss(textUsed);

  const gX = 36;
  const gY = 112;
  const sq = 12;
  const gap = 3;
  const pitch = sq + gap; // 15 => 52 * 15 = 780 wide, 7 * 15 = 105 tall

  // Month labels
  let monthLabelsSvg = "";
  let lastMonth = -1;
  let lastLabelWeek = -99;
  weeks.forEach((week, wi) => {
    const first = week[0];
    if (!first) return;
    const m = Number(first.date.split("-")[1]) - 1;
    if (m !== lastMonth && wi < 50 && wi - lastLabelWeek >= 3) {
      lastMonth = m;
      lastLabelWeek = wi;
      monthLabelsSvg += `<text x="${gX + wi * pitch}" y="${gY - 12}" font-size="12" font-weight="500" fill="${theme.muted}">${months[m]}</text>`;
    }
  });

  // Order longest streak dates chronologically so they light up day by day
  const orderedLongest = [...streaks.longestDates].sort();
  const longestIndexMap = new Map(orderedLongest.map((d, i) => [d, i]));

  let calSvg = "";
  let streakCss = "";
  weeks.forEach((week, wi) => {
    const wGrp = Math.floor(wi / 3); // 0..17
    week.forEach((day, di) => {
      const x = gX + wi * pitch;
      const y = gY + di * pitch;
      const fill = theme.squares[Math.max(0, Math.min(4, day.level))];
      const isLong = longestIndexMap.has(day.date);

      calSvg += `<rect class="cal-d wg${wGrp}" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="2.5" fill="${fill}"/>`;
      if (isLong) {
        const sIdx = longestIndexMap.get(day.date);
        const delay = (1.9 + sIdx * 0.08).toFixed(2);
        streakCss += `.st${sIdx}{animation-delay:${delay}s;}`;
        calSvg += `<rect class="st-hi st${sIdx}" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="2.5" fill="${theme.streakGlow}" stroke="${theme.text}" stroke-width="1"/>`;
      }
    });
  });

  let wgCss = "";
  for (let g = 0; g < 18; g++) {
    wgCss += `.wg${g}{animation-delay:${(g * 0.07).toFixed(2)}s;}`;
  }

  // Legend below graph
  const legY = gY + 7 * pitch + 24;
  let legendSvg = `<text x="${gX}" y="${legY + 10}" font-size="12" fill="${theme.muted}">Less</text>`;
  theme.squares.forEach((col, i) => {
    legendSvg += `<rect x="${gX + 38 + i * 16}" y="${legY}" width="12" height="12" rx="2.5" fill="${col}"/>`;
  });
  legendSvg += `<text x="${gX + 38 + 5 * 16 + 6}" y="${legY + 10}" font-size="12" fill="${theme.muted}">More</text>`;

  // Right side 3 stat panels
  const rx = 856;
  const rw = 388;
  const statPanels = [
    {
      label: "Total Contributions",
      value: String(totalContrib),
      sub: "Last 52 weeks",
      accent: false,
    },
    {
      label: "Current Streak",
      value: `${streaks.current} days`,
      sub: curRange,
      accent: false,
    },
    {
      label: "Longest Streak",
      value: `${streaks.longest} days`,
      sub: longRange,
      accent: true,
    },
  ];

  let rightSvg = "";
  statPanels.forEach((p, idx) => {
    const py = 82 + idx * 76;
    rightSvg += `
      <rect x="${rx}" y="${py}" width="${rw}" height="64" rx="10" fill="${theme.tileBg}" stroke="${p.accent ? theme.squares[3] : theme.border}" stroke-width="1"/>
      <text x="${rx + 18}" y="${py + 26}" font-size="13" font-weight="500" fill="${theme.muted}">${esc(p.label)}</text>
      <text x="${rx + 18}" y="${py + 48}" font-size="12" font-weight="400" fill="${theme.muted}">${esc(p.sub)}</text>
      <text x="${rx + rw - 18}" y="${py + 41}" text-anchor="end" font-size="24" font-weight="700" fill="${p.accent ? theme.squares[4] : theme.text}">${esc(p.value)}</text>
    `;
  });

  const css = `${fontCss}
    @keyframes calPop {
      0%, 2% { opacity: 0; }
      9%, 85% { opacity: 1; }
      93%, 100% { opacity: 0; }
    }
    @keyframes streakLit {
      0%, 2% { opacity: 0; }
      8%, 85% { opacity: 1; }
      93%, 100% { opacity: 0; }
    }
    .cal-d { animation: calPop 13s ease-in-out infinite backwards; }
    .st-hi { animation: streakLit 13s ease-in-out infinite backwards; }
    ${wgCss}
    ${streakCss}
  `;

  const body = `
    <rect x="36" y="28" width="12" height="12" rx="2.5" fill="${theme.squares[3]}"/>
    <text x="58" y="39" font-size="14" font-weight="700" letter-spacing="1.5" fill="${theme.muted}">STREAK</text>
    ${gh.isSample ? sampleBadge(theme, W - 132, 22) : ""}
    <line x1="36" y1="58" x2="${W - 36}" y2="58" stroke="${theme.border}" stroke-width="1"/>
    ${monthLabelsSvg}
    ${calSvg}
    ${legendSvg}
    ${rightSvg}
  `;

  return wrapSvg({ width: W, height: H, theme, css, body, title: "Contribution Streak" });
}

// 7a. PROJECTS HEADING CARD (1280 x 72)
async function renderProjectsHeading(theme) {
  const W = 1280;
  const H = 72;
  const sub = "Selected public apps & projects";
  const fontCss = await fontFaceCss("PROJECTS" + sub);

  const css = `${fontCss}
    @keyframes sqPulse {
      0%, 100% { opacity: 0.45; }
      40%, 70% { opacity: 1; }
    }
    .p-dot { animation: sqPulse 10s ease-in-out infinite backwards; }
  `;

  const body = `
    <rect class="p-dot" x="36" y="30" width="12" height="12" rx="2.5" fill="${theme.squares[3]}"/>
    <text x="58" y="41" font-size="15" font-weight="700" letter-spacing="1.8" fill="${theme.text}">PROJECTS</text>
    <text x="${W - 36}" y="41" text-anchor="end" font-size="14" font-weight="400" fill="${theme.muted}">${esc(sub)}</text>
  `;

  return wrapSvg({ width: W, height: H, theme, css, body, title: "Projects" });
}

// Wrap text into up to 2 lines cleanly
function wrapTwoLines(str, maxChars) {
  const words = str.split(" ");
  let l1 = "";
  let l2 = "";
  for (const w of words) {
    if ((l1 + " " + w).trim().length <= maxChars && !l2) {
      l1 = (l1 + " " + w).trim();
    } else {
      l2 = (l2 + " " + w).trim();
    }
  }
  return [l1, l2].filter(Boolean);
}

// 7b. PROJECT CARD (630 x 216, half width)
async function renderProjectCard(theme, proj, idx) {
  const W = 630;
  const H = 216;
  const lines = wrapTwoLines(proj.description, 52);
  const textUsed =
    proj.name + proj.description + proj.language + proj.tags.join("") + "↗";
  const fontCss = await fontFaceCss(textUsed);

  // Decorative 3x3 mini contribution squares in top-left
  const rand = seededRand("proj-" + proj.id);
  let miniGrid = "";
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const lvl = 1 + Math.floor(rand() * 4);
      miniGrid += `<rect class="m-sq" x="${32 + c * 9}" y="${30 + r * 9}" width="7" height="7" rx="1.5" fill="${theme.squares[lvl]}"/>`;
    }
  }

  let tagsSvg = "";
  let tx = W - 32;
  for (const tag of [...proj.tags].reverse()) {
    const tw = Math.max(54, tag.length * 9 + 20);
    tx -= tw;
    tagsSvg += `
      <rect x="${tx}" y="156" width="${tw}" height="26" rx="6" fill="${theme.badgeBg}" stroke="${theme.border}" stroke-width="1"/>
      <text x="${tx + tw / 2}" y="173" text-anchor="middle" font-size="12" font-weight="500" fill="${theme.muted}">${esc(tag)}</text>
    `;
    tx -= 8;
  }

  const css = `${fontCss}
    @keyframes cardBuild {
      0%, 2% { opacity: 0; transform: translateY(6px); }
      12%, 85% { opacity: 1; transform: translateY(0); }
      93%, 100% { opacity: 0; transform: translateY(6px); }
    }
    .p-body { animation: cardBuild 12s ease-in-out infinite backwards; animation-delay: ${(idx * 0.25).toFixed(2)}s; }
  `;

  const body = `
    <g class="p-body">
      ${miniGrid}
      <text x="72" y="51" font-size="22" font-weight="700" fill="${theme.text}">${esc(proj.name)}</text>
      <text x="${W - 32}" y="50" text-anchor="end" font-size="20" font-weight="600" fill="${theme.squares[3]}">↗</text>
      <text x="32" y="96" font-size="15" font-weight="400" fill="${theme.muted}">${esc(lines[0] || "")}</text>
      ${lines[1] ? `<text x="32" y="120" font-size="15" font-weight="400" fill="${theme.muted}">${esc(lines[1])}</text>` : ""}
      <line x1="32" y1="142" x2="${W - 32}" y2="142" stroke="${theme.border}" stroke-width="1"/>
      <rect x="32" y="163" width="11" height="11" rx="2.5" fill="${theme.squares[3]}"/>
      <text x="52" y="173" font-size="14" font-weight="600" fill="${theme.text}">${esc(proj.language)}</text>
      ${tagsSvg}
    </g>
  `;

  return wrapSvg({ width: W, height: H, theme, css, body, title: `Project: ${proj.name}` });
}

// 8. LINK BUTTON CARD (300 x 92, 23% width each)
async function renderLinkCard(theme, link, idx) {
  const W = 300;
  const H = 92;
  const fontCss = await fontFaceCss(link.label + link.handle);
  const iconPath = getIconPath(link.slug);

  const css = `${fontCss}
    @keyframes btnIn {
      0%, 2% { opacity: 0; transform: scale(0.95); }
      10%, 86% { opacity: 1; transform: scale(1); }
      94%, 100% { opacity: 0; transform: scale(0.95); }
    }
    .lk { transform-origin: 150px 46px; animation: btnIn 11s ease-in-out infinite backwards; animation-delay: ${(idx * 0.2).toFixed(2)}s; }
  `;

  const body = `
    <g class="lk">
      <rect x="18" y="20" width="52" height="52" rx="11" fill="${theme.tileBg}" stroke="${theme.border}" stroke-width="1"/>
      <g transform="translate(31,33) scale(1.08)">
        <path d="${iconPath}" fill="${theme.squares[4]}"/>
      </g>
      <text x="86" y="42" font-size="17" font-weight="700" fill="${theme.text}">${esc(link.label)}</text>
      <text x="86" y="64" font-size="13" font-weight="400" fill="${theme.muted}">${esc(link.handle)}</text>
    </g>
  `;

  return wrapSvg({ width: W, height: H, theme, css, body, title: `${link.label} (${link.handle})` });
}

// 9. FOOTER CARD (1280 x 112) — git push origin main + square progress bar + Everything up-to-date
async function renderFooter(theme) {
  const W = 1280;
  const H = 112;
  const cmd = "$ git push origin main";
  const done = "Everything up-to-date";
  const fontCss = await fontFaceCss(cmd + done);

  const count = 28;
  const sq = 14;
  const gap = 5;
  const startX = 360;
  const sqY = 49;

  let barSvg = "";
  let barCss = "";
  for (let i = 0; i < count; i++) {
    const x = startX + i * (sq + gap);
    const lvl = i > 20 ? 4 : i > 12 ? 3 : i > 5 ? 2 : 1;
    barCss += `.fb${i}{animation-delay:${(0.3 + i * 0.06).toFixed(2)}s;}`;
    barSvg += `<rect x="${x}" y="${sqY}" width="${sq}" height="${sq}" rx="3" fill="${theme.squares[0]}"/>`;
    barSvg += `<rect class="f-sq fb${i}" x="${x}" y="${sqY}" width="${sq}" height="${sq}" rx="3" fill="${theme.squares[lvl]}"/>`;
  }

  const css = `${fontCss}
    @keyframes barFill {
      0%, 2% { opacity: 0; }
      7%, 85% { opacity: 1; }
      93%, 100% { opacity: 0; }
    }
    @keyframes donePop {
      0%, 18% { opacity: 0; }
      25%, 85% { opacity: 1; }
      93%, 100% { opacity: 0; }
    }
    .f-sq { animation: barFill 11s ease-in-out infinite backwards; }
    .f-done { animation: donePop 11s ease-in-out infinite backwards; }
    ${barCss}
  `;

  const body = `
    <rect x="36" y="50" width="12" height="12" rx="2.5" fill="${theme.squares[3]}"/>
    <text x="58" y="61" font-size="18" font-weight="600" fill="${theme.text}">${esc(cmd)}</text>
    ${barSvg}
    <text class="f-done" x="${W - 36}" y="61" text-anchor="end" font-size="18" font-weight="600" fill="${theme.squares[4]}">${esc(done)}</text>
  `;

  return wrapSvg({ width: W, height: H, theme, css, body, title: "git push origin main — Everything up-to-date" });
}

function pictureTag(name, alt, width) {
  return `<picture>
  <source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="profile/cards/${name}-light.svg">
  <img alt="${esc(alt)}" src="profile/cards/${name}-dark.svg" width="${width}">
</picture>`;
}

function buildReadme() {
  const [p0, p1, p2, p3] = config.projects;
  const linkTags = config.links
    .map(
      (l) =>
        `<a href="${l.url}">${pictureTag(`link-${l.id}`, `${l.label}: ${l.handle}`, "23%").replace(/\n/g, "")}</a>`
    )
    .join(" ");

  return `<div align="center">

${pictureTag("header", `${config.fullName} (${config.username}) — ${config.role}`, "100%")}

${pictureTag("about", `About ${config.fullName} as a git log`, "100%")}

${pictureTag("stack", `Tech stack: ${config.stack.map((s) => s.name).join(", ")}`, "100%")}

<p>
  ${pictureTag("stats", "GitHub stats: commits, PRs, issues, stars and repos", "49%")}
  ${pictureTag("languages", "Top programming languages breakdown", "49%")}
</p>

${pictureTag("streak", "52-week GitHub contribution streak and calendar", "100%")}

${pictureTag("projects-heading", "Selected public projects and apps", "100%")}

<p>
  <a href="${p0.url}">${pictureTag(`project-${p0.id}`, `${p0.name} — ${p0.description}`, "49%")}</a>
  <a href="${p1.url}">${pictureTag(`project-${p1.id}`, `${p1.name} — ${p1.description}`, "49%")}</a>
</p>

<p>
  <a href="${p2.url}">${pictureTag(`project-${p2.id}`, `${p2.name} — ${p2.description}`, "49%")}</a>
  <a href="${p3.url}">${pictureTag(`project-${p3.id}`, `${p3.name} — ${p3.description}`, "49%")}</a>
</p>

<p>
  ${linkTags}
</p>

${pictureTag("footer", "git push origin main — Everything up-to-date", "100%")}

</div>
`;
}

async function main() {
  fs.mkdirSync(cardsDir, { recursive: true });
  const gh = loadGithubData();
  const portraitNorm = await buildPortraitGrid();

  const outputs = [];
  for (const theme of [THEMES.light, THEMES.dark]) {
    const t = theme.name;
    outputs.push([`header-${t}.svg`, await renderHeader(theme, portraitNorm)]);
    outputs.push([`about-${t}.svg`, await renderAbout(theme)]);
    outputs.push([`stack-${t}.svg`, await renderStack(theme)]);
    outputs.push([`stats-${t}.svg`, await renderStats(theme, gh)]);
    outputs.push([`languages-${t}.svg`, await renderLanguages(theme, gh)]);
    outputs.push([`streak-${t}.svg`, await renderStreak(theme, gh)]);
    outputs.push([`projects-heading-${t}.svg`, await renderProjectsHeading(theme)]);

    for (let i = 0; i < config.projects.length; i++) {
      const p = config.projects[i];
      outputs.push([`project-${p.id}-${t}.svg`, await renderProjectCard(theme, p, i)]);
    }
    for (let i = 0; i < config.links.length; i++) {
      const l = config.links[i];
      outputs.push([`link-${l.id}-${t}.svg`, await renderLinkCard(theme, l, i)]);
    }
    outputs.push([`footer-${t}.svg`, await renderFooter(theme)]);
  }

  for (const [file, svg] of outputs) {
    fs.writeFileSync(path.join(cardsDir, file), svg, "utf8");
  }

  fs.writeFileSync(path.join(rootDir, "README.md"), buildReadme(), "utf8");
  console.log(`Rendered ${outputs.length} SVG cards (sample=${gh.isSample}) and README.md`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
