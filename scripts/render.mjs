// Draws the profile pictures as SVG. Everything here is pure: data in, SVG text out.
import { pixelText, pixelWidth } from "./font.mjs"
import { summarize } from "./calendar.mjs"

const U = 8 // one pixel of the room, in SVG units
const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace"

export const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")

function hash(str) {
  let h = 2166136261
  for (const ch of String(str)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619) >>> 0 }
  return h >>> 0
}
function rng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n))
function shade(hex, amt) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || "")
  const n = parseInt(m ? m[1] : "3178c6", 16)
  const ch = (v) => clamp(Math.round(v + amt * 255), 0, 255)
  return "#" + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => ch(v).toString(16).padStart(2, "0")).join("")
}
const trunc = (s, n) => (s.length > n ? s.slice(0, n - 1) + "…" : s)

/** Greedy word wrap to at most `lines` lines of `width` characters. */
function wrap(text, width, lines) {
  const words = String(text || "").split(/\s+/).filter(Boolean)
  const out = []
  let cur = ""
  let overflow = false
  for (let i = 0; i < words.length; i++) {
    const w = words[i]
    const next = (cur + " " + w).trim()
    if (cur && next.length > width) {
      if (out.length === lines - 1) { overflow = true; break }
      out.push(cur)
      cur = w
    } else {
      cur = next
    }
  }
  if (cur) out.push(cur)
  if (overflow && out.length) {
    let last = out[out.length - 1].replace(/[,;:\-–—]+$/, "")
    while (last.length + 1 > width && last.includes(" ")) last = last.slice(0, last.lastIndexOf(" ")).replace(/[,;:\-–—]+$/, "")
    out[out.length - 1] = (last.length + 1 > width ? last.slice(0, width - 1) : last) + "…"
  }
  return out
}

const rect = (x, y, w, h, fill, extra = "") => `<rect x="${x * U}" y="${y * U}" width="${w * U}" height="${h * U}" fill="${fill}"${extra ? " " + extra : ""}/>`

// ---------------------------------------------------------------------------------------------------------------------
// The room
// ---------------------------------------------------------------------------------------------------------------------
export function roomSvg(d) {
  const W = 110 * U
  const H = 46 * U
  const out = []
  const push = (s) => out.push(s)

  // wall with faint stripes, floor with planks
  push(rect(0, 0, 110, 37, "#151a2e"))
  for (let x = 3; x < 110; x += 6) push(rect(x, 0, 1, 37, "#12162a"))
  push(rect(0, 36, 110, 1, "#2a1d1a"))
  push(rect(0, 37, 110, 9, "#3b2b26"))
  for (const y of [40, 43]) push(rect(0, y, 110, 1, "#2f221e"))
  for (const [x, y] of [[12, 37], [30, 37], [47, 40], [66, 40], [85, 40], [8, 43], [24, 43], [58, 43], [92, 43]]) push(rect(x, y, 1, 3, "#2f221e"))

  // window: night sky, moon, twinkling stars, skyline
  push(rect(3, 5, 24, 19, "#0b0e1c"))
  push(rect(4, 6, 22, 17, "#0a1a3a"))
  push(rect(4, 6, 22, 5, "#0c2146"))
  push(rect(19, 7, 4, 1, "#f4e9b8") + rect(18, 8, 6, 3, "#f4e9b8") + rect(19, 11, 4, 1, "#f4e9b8") + rect(21, 8, 3, 3, "#0c2146"))
  const stars = [[6, 7], [9, 9], [12, 7], [15, 10], [25, 7], [7, 12], [16, 8], [11, 12]]
  stars.forEach(([x, y], i) => push(rect(x, y, 1, 1, "#ffffff", `class="tw" style="animation-delay:${(i * 0.6).toFixed(1)}s"`)))
  const sky = [[4, 18, 4, 5], [8, 15, 3, 8], [11, 19, 4, 4], [15, 14, 3, 9], [18, 18, 4, 5], [22, 16, 4, 7]]
  for (const [x, y, w, h] of sky) push(rect(x, y, w, h, "#0f2a4d"))
  for (const [x, y] of [[9, 17], [9, 20], [16, 16], [16, 19], [23, 18], [5, 20], [12, 21], [19, 20]]) push(rect(x, y, 1, 1, "#f5d76e", `opacity=".85"`))
  push(rect(14, 6, 1, 17, "#0b0e1c") + rect(4, 14, 22, 1, "#0b0e1c"))
  push(rect(2, 24, 26, 1, "#5a3e2f"))

  // name sign
  const name = (d.login || "profile").toUpperCase()
  const px = pixelWidth(name, 3) <= 30 * U ? 3 : 2
  const plateW = Math.max(18, Math.ceil((pixelWidth(name, px) + 5 * U) / U))
  const plateX = 55 - plateW / 2
  push(rect(55 - 12, 0, 1, 1, "#3a3f55") + rect(55 + 11, 0, 1, 1, "#3a3f55"))
  push(rect(plateX, 1, plateW, 5, "#2a2218"))
  push(rect(plateX + 0.25, 1.25, plateW - 0.5, 4.5, "#f1e7c9"))
  push(pixelText(name, (55 * U) - pixelWidth(name, px) / 2, 3.5 * U - (7 * px) / 2, px, "#2a2218"))

  // lamp and its light
  push(`<polygon points="${29 * U},${20 * U} ${36 * U},${20 * U} ${41 * U},${29 * U} ${24 * U},${29 * U}" fill="#f4d35e" class="glow"/>`)
  push(rect(31, 28, 4, 1, "#3a3f55") + rect(32, 20, 1, 8, "#3a3f55") + rect(30, 17, 5, 2, "#e8b930") + rect(29, 19, 7, 1, "#c9971c"))

  // chair under the desk, then the desk
  push(rect(49, 31, 11, 1, "#262b3d") + rect(54, 32, 2, 3, "#262b3d") + rect(50, 35, 10, 1, "#262b3d") + rect(50, 36, 1, 1, "#262b3d") + rect(59, 36, 1, 1, "#262b3d"))
  push(rect(26, 29, 54, 2, "#6b4a35") + rect(26, 29, 54, 1, "#7d5a43"))
  push(rect(27, 31, 2, 6, "#523829") + rect(77, 31, 2, 6, "#523829"))

  // monitor with scrolling commits
  push(rect(40, 10, 30, 16, "#2b3147") + rect(41, 11, 28, 13, "#08121f"))
  push(rect(54, 26, 2, 2, "#2b3147") + rect(51, 28, 8, 1, "#2b3147"))
  const feed = (d.feed && d.feed.length ? d.feed : [{ sha: "0000000", text: "no recent commits" }]).slice(0, 10)
  const LH = 13
  const clipX = 41 * U
  const lines = (offsetY) =>
    feed.map((c, i) => {
      const y = offsetY + i * LH
      const msg = trunc(c.text, 31)
      return `<text x="${clipX + 6}" y="${y}" font-family="${MONO}" font-size="9" fill="#5b8f6a">${esc(c.sha)}<tspan fill="#7ee787" dx="5">${esc(msg)}</tspan></text>`
    }).join("")
  push(`<defs><clipPath id="screen"><rect x="${clipX}" y="${11 * U}" width="${28 * U}" height="${13 * U}"/></clipPath></defs>`)
  push(`<g clip-path="url(#screen)">`)
  push(`<text x="${clipX + 6}" y="${11 * U + 13}" font-family="${MONO}" font-size="9" fill="#d7e3f4">$ git log --oneline</text>`)
  push(`<rect class="blink" x="${clipX + 6 + 19 * 5.4 + 4}" y="${11 * U + 5}" width="5" height="9" fill="#d7e3f4"/>`)
  push(`<g clip-path="url(#feedclip)"><g class="scroll" style="animation-duration:${feed.length * 2.2}s">${lines(11 * U + 32)}${lines(11 * U + 32 + feed.length * LH)}</g></g>`)
  push(`</g>`)
  push(`<defs><clipPath id="feedclip"><rect x="${clipX}" y="${11 * U + 17}" width="${28 * U}" height="${13 * U - 17}"/></clipPath></defs>`)

  // rubber duck on the monitor, keyboard, mug with steam
  push(rect(62, 8, 4, 2, "#f6c945") + rect(64, 6.5, 2, 1.5, "#f6c945") + rect(66, 7, 1, 0.5, "#f08c2e") + rect(65, 6.9, 0.5, 0.5, "#1a1a1a") + rect(61, 8, 1, 1, "#e2b32e"))
  push(rect(44, 28, 14, 1, "#2b3147") + rect(45, 28, 12, 1, "#3a4160", `opacity=".6"`))
  push(rect(72, 26, 3, 3, "#e9e4d8") + rect(75, 27, 1, 1, "#e9e4d8") + rect(72, 26, 3, 1, "#8a5a2c"))
  ;[0, 0.9, 1.8].forEach((delay, i) => push(rect(72 + i, 25, 1, 1, "#ffffff", `class="steam" style="animation-delay:${delay}s"`)))

  // shelves: one book per project, coloured by its main language
  push(rect(84, 15, 22, 1, "#5a3e2f") + rect(84, 26, 22, 1, "#5a3e2f"))
  push(rect(85, 16, 1, 1, "#3e2b20") + rect(104, 16, 1, 1, "#3e2b20") + rect(85, 27, 1, 1, "#3e2b20") + rect(104, 27, 1, 1, "#3e2b20"))
  const books = (d.projects || []).slice(0, 8)
  const place = (list, baseY, startX, limitX) => {
    let x = startX
    for (const p of list) {
      const r = rng(hash(p.name))
      const w = 2 + Math.floor(r() * 2)
      const h = 6 + Math.floor(r() * 4)
      if (x + w > limitX) break
      const base = shade(p.color || "#3178c6", (r() - 0.5) * 0.5)
      push(rect(x, baseY - h, w, h, base))
      push(rect(x, baseY - h + 1, w, 0.5, "#ffffff", `opacity=".35"`))
      push(rect(x, baseY - 3, w, 1, shade(base, 0.28)))
      push(rect(x, baseY - h, 0.5, h, "#000000", `opacity=".25"`))
      x += w + (r() < 0.3 ? 1 : 0)
    }
  }
  place(books.slice(0, 4), 15, 86, 105)
  place(books.slice(4), 26, 86, 98)
  push(rect(100, 24, 4, 2, "#8a4b2a") + rect(101, 19, 2, 5, "#3f9c4f") + rect(99, 21, 2, 1, "#3f9c4f") + rect(99, 20, 1, 2, "#3f9c4f") + rect(103, 21, 1, 2, "#3f9c4f"))

  // framed prompt on the wall
  push(rect(72, 3, 10, 7, "#2b3147") + rect(73, 4, 8, 5, "#0f1424"))
  push(pixelText(">_", 74.1 * U, 5.1 * U, 2, "#7ee787"))
  push(rect(78.2, 7.6, 1.6, 0.5, "#7ee787", `class="blink"`))

  // rug and a sleeping dog
  push(rect(38, 40, 36, 4, "#4a2f55") + rect(38, 41, 36, 1, "#6a4377") + rect(38, 43, 36, 1, "#6a4377") + rect(37, 41, 1, 2, "#4a2f55") + rect(74, 41, 1, 2, "#4a2f55"))
  push(rect(60, 38, 8, 3, "#c58b4e") + rect(66, 37, 3, 3, "#c58b4e") + rect(66, 36, 1, 2, "#8a5a2c") + rect(58, 39, 2, 1, "#c58b4e") + rect(69, 38.5, 1, 1, "#2a1a10") + rect(60, 40, 8, 1, "#a8713b"))
  push(pixelText("Z", 70.5 * U, 33 * U, 2, "#8da2c8").replace("<path", `<path class="zz"`))
  push(pixelText("Z", 73 * U, 31 * U, 2, "#8da2c8").replace("<path", `<path class="zz" style="animation-delay:1.4s"`))

  const css = `
    .tw{animation:tw 3.2s ease-in-out infinite}
    @keyframes tw{0%,100%{opacity:.25}50%{opacity:1}}
    .glow{opacity:.08;animation:glow 5s ease-in-out infinite}
    @keyframes glow{0%,100%{opacity:.06}50%{opacity:.12}}
    .blink{animation:blink 1.1s steps(1) infinite}
    @keyframes blink{50%{opacity:0}}
    .scroll{animation:scroll linear infinite}
    @keyframes scroll{from{transform:translateY(0)}to{transform:translateY(-${feed.length * LH}px)}}
    .steam{opacity:0;animation:steam 2.7s ease-out infinite}
    @keyframes steam{0%{opacity:0;transform:translateY(0)}20%{opacity:.7}100%{opacity:0;transform:translateY(-${3 * U}px)}}
    .zz{opacity:0;animation:zz 3.6s ease-out infinite}
    @keyframes zz{0%{opacity:0;transform:translateY(0)}25%{opacity:.9}100%{opacity:0;transform:translateY(-${3 * U}px)}}
    @media (prefers-reduced-motion: reduce){*{animation:none!important}.steam,.zz{opacity:.5}}
  `
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Pixel-art desk with a monitor scrolling ${esc(d.login)}'s latest commits and a shelf with one book for each project" shape-rendering="crispEdges"><style>${css}</style><rect width="${W}" height="${H}" rx="${U * 2}" fill="#151a2e"/><clipPath id="round"><rect width="${W}" height="${H}" rx="${U * 2}"/></clipPath><g clip-path="url(#round)">${out.join("")}</g></svg>`
}

// ---------------------------------------------------------------------------------------------------------------------
// Profile card and stats
// ---------------------------------------------------------------------------------------------------------------------
const PANEL = `fill="#0f131c" stroke="#1d2330"`

function identicon(name, x, y, cell, fillBase = "#2f7fd1") {
  const r = rng(hash(name))
  let s = ""
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 4; col++) {
      if (r() < 0.5) continue
      const c = shade(fillBase, (r() - 0.5) * 0.3)
      for (const cx of [col, 7 - col]) s += `<rect x="${x + cx * cell}" y="${y + row * cell}" width="${cell}" height="${cell}" fill="${c}"/>`
    }
  }
  return s
}

export function profileSvg(d) {
  const W = 880
  const H = 150
  const avatar = d.avatar
    ? `<defs><clipPath id="avatar-clip"><rect width="96" height="96" rx="14"/></clipPath></defs><g clip-path="url(#avatar-clip)"><image href="${d.avatar}" x="0" y="0" width="96" height="96" style="image-rendering:pixelated" preserveAspectRatio="xMidYMid slice"/></g><rect x=".75" y=".75" width="94.5" height="94.5" rx="14" fill="none" stroke="#2d3648" stroke-width="1.5"/>`
    : `<rect width="96" height="96" rx="14" fill="#12233d" stroke="#2d3648" stroke-width="1.5"/>${identicon(d.login, 8, 8, 10)}`
  const displayName = (d.name && d.name.trim()) || d.login
  const factsList = []
  if (displayName.toLowerCase() !== String(d.login || "").toLowerCase()) factsList.push(`@${d.login}`)
  if (d.location) factsList.push(d.location)
  if ((d.followers ?? 0) > 0) factsList.push(`${d.followers} ${d.followers === 1 ? "follower" : "followers"}`)
  factsList.push(`${d.repoCount ?? 0} ${d.repoCount === 1 ? "repository" : "repositories"}`)
  if ((d.stars ?? 0) > 0) factsList.push(`★ ${d.stars} ${d.stars === 1 ? "star" : "stars"}`)
  const facts = factsList.join("  ·  ")
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(displayName)} (@${esc(d.login)}). ${esc(d.tagline)}" shape-rendering="crispEdges"><rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="16" ${PANEL}/>
  ${pixelText(displayName, 36, 30, 4, "#ffffff")}
  <text x="36" y="92" font-family="${MONO}" font-size="16" fill="#c3cadb" shape-rendering="auto">${esc(trunc(d.tagline, 62))}</text>
  <text x="36" y="124" font-family="${MONO}" font-size="12" fill="#8b93a7" shape-rendering="auto">${esc(facts)}</text>
  <g transform="translate(${W - 36 - 96},27)">${avatar}</g></svg>`
}

export function statsSvg(d) {
  const W = 880
  const H = 116
  const hasCalendar = Array.isArray(d.calendar) && d.calendar.length > 0
  const activeDays = hasCalendar ? summarize(d.calendar).active : null
  const third = (d.stars ?? 0) > 0 ? [String(d.stars), "STARS"] : [String(d.repoCount ?? 0), "REPOS"]
  const fourth = activeDays !== null ? [String(activeDays), "ACTIVE DAYS"] : [`${d.bestStreak ?? 0}D`, "BEST STREAK"]
  const items = [
    [String(d.commits ?? 0), "COMMITS"],
    [String(d.prs ?? 0), "PULL REQS"],
    third,
    fourth,
  ]
  const col = (W - 48) / 4
  const cells = items.map(([n, label], i) => pixelText(n, 28 + i * col, 20, 5, "#ffffff") + pixelText(label, 28 + i * col, 68, 2, "#8b93a7")).join("")
  const note = esc(d.statsNote || "")
  const summary = items.map(([n, label]) => `${n} ${label.toLowerCase()}`).join(", ")
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(d.login)}: ${esc(summary)}" shape-rendering="crispEdges"><rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="16" ${PANEL}/>${cells}${note ? `<text x="${W - 28}" y="${H - 11}" text-anchor="end" font-family="${MONO}" font-size="10" fill="#8b93a7" shape-rendering="auto">${note}</text>` : ""}</svg>`
}

export function headingSvg(text) {
  const W = 880
  const H = 40
  const w = pixelWidth("> " + text, 4)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(text)}" shape-rendering="crispEdges">${pixelText("> " + text, 0, 6, 4, "#4ade80")}<line x1="${w + 16}" y1="20" x2="${W}" y2="20" stroke="#25402f" stroke-width="2" stroke-dasharray="4 6"/></svg>`
}

const SOCIAL_ICONS = {
  linkedin: [".X.....", ".......", ".X.XXX.", ".X.X..X", ".X.X..X", ".X.X..X", ".X.X..X"],
  email: ["XXXXXXX", "XX...XX", "X.X.X.X", "X..X..X", "X.....X", "X.....X", "XXXXXXX"],
  github: ["X......", ".X.....", "..X....", ".X.....", "X......", ".......", "...XXXX"],
}

export function badgeSvg(iconKey, label, value) {
  const H = 38
  const fullTextLen = label.length + (value ? value.length + 3 : 0)
  const W = Math.round(42 + fullTextLen * 7.25 + 18)
  const icon = (SOCIAL_ICONS[iconKey] || SOCIAL_ICONS.github)
    .flatMap((row, cy) => [...row].map((ch, cx) => (ch === "X" ? `<rect x="${16 + cx * 2}" y="${12 + cy * 2}" width="2" height="2" fill="#4ade80"/>` : "")))
    .join("")
  const text = value
    ? `${esc(label)}<tspan fill="#5a647a"> · </tspan><tspan fill="#c3cadb" font-weight="400">${esc(value)}</tspan>`
    : esc(label)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(label)}${value ? `: ${esc(value)}` : ""}" shape-rendering="crispEdges"><rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="10" ${PANEL}/>${icon}<text x="40" y="23" font-family="${MONO}" font-size="12" font-weight="700" fill="#ffffff" shape-rendering="auto">${text}</text></svg>`
}

export function cardSvg(p) {
  const W = 430
  const H = 150
  const desc = wrap(p.description || "A project in progress.", 38, 3)
  const STAR = ["...X...", "..XXX..", "XXXXXXX", ".XXXXX.", "..XXX..", ".XX.XX.", ".X...X."]
  const ARROW = ["..XXXXX", "....XXX", "...XX.X", "..XX..X", ".XX...X", "XX.....", "X......"]
  const pixIcon = (grid, x, y, fill) => grid.flatMap((row, cy) => [...row].map((ch, cx) => (ch === "X" ? `<rect x="${x + cx * 2}" y="${y + cy * 2}" width="2" height="2" fill="${fill}"/>` : ""))).join("")
  const footerLeft = (p.stars ?? 0) > 0
    ? `${pixIcon(STAR, 16, 121, "#4ade80")}${pixelText(String(p.stars), 38, 122, 2, "#4ade80")}`
    : `${pixIcon(ARROW, 16, 122, "#4ade80")}${pixelText(p.homepage ? "LIVE" : "REPO", 36, 124, 1.5, "#8b93a7")}`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(p.name)}: ${esc(p.description || "")}" shape-rendering="crispEdges"><rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="14" ${PANEL}/>
  <rect x="16" y="16" width="96" height="96" rx="10" fill="#12233d"/>${identicon(p.name, 24, 24, 10, p.color || "#2f7fd1")}
  <text x="128" y="36" font-family="${MONO}" font-size="15" font-weight="700" fill="#ffffff" shape-rendering="auto">${esc(trunc(p.name, 24))}</text>
  ${desc.map((l, i) => `<text x="128" y="${58 + i * 17}" font-family="${MONO}" font-size="12" fill="#9aa3b8" shape-rendering="auto">${esc(l)}</text>`).join("")}
  ${footerLeft}
  ${p.language ? `<circle cx="${W - 16 - (p.language.length * 6.6) - 14}" cy="130" r="5" fill="${esc(p.color || "#3178c6")}"/><text x="${W - 16}" y="134" text-anchor="end" font-family="${MONO}" font-size="11" fill="#8b93a7" shape-rendering="auto">${esc(p.language)}</text>` : ""}</svg>`
}

// ---------------------------------------------------------------------------------------------------------------------
// Activity: a year of contributions as pixels, with streaks
// ---------------------------------------------------------------------------------------------------------------------
export function activitySvg(d) {
  const weeks = d.calendar && d.calendar.length ? d.calendar : [[0]]
  const sum = summarize(weeks)
  const W = 880
  const H = 216
  const cell = 8, gap = 2, step = cell + gap
  const gx = 28, gy = 84
  const max = Math.max(1, ...weeks.flat())
  const level = (n) => (n <= 0 ? 0 : Math.min(4, 1 + Math.floor((n / max) * 3.999)))
  const ramp = ["#161c28", "#0f4a2c", "#127a3e", "#22b455", "#6ff0a0"]
  let grid = ""
  weeks.forEach((w, wi) => w.forEach((n, di) => {
    const last = wi === weeks.length - 1 && di === w.length - 1
    grid += `<rect x="${gx + wi * step}" y="${gy + di * step}" width="${cell}" height="${cell}" fill="${ramp[level(n)]}"${last ? ` class="today"` : ""}/>`
  }))
  const gridW = weeks.length * step - gap
  const legendX = gx + gridW - (5 * step + pixelWidth("MORE", 1.5) + pixelWidth("LESS", 1.5) + 16)
  const legend = pixelText("LESS", legendX, gy + 7 * step + 6, 1.5, "#8b93a7") + ramp.map((c, i) => `<rect x="${legendX + pixelWidth("LESS", 1.5) + 8 + i * step}" y="${gy + 7 * step + 5}" width="${cell}" height="${cell}" fill="${c}"/>`).join("") + pixelText("MORE", legendX + pixelWidth("LESS", 1.5) + 16 + 5 * step, gy + 7 * step + 6, 1.5, "#8b93a7")
  const sx = gx + gridW + 56
  const stat = (label, value, i) => pixelText(label, sx, 48 + i * 56, 2, "#8b93a7") + pixelText(value, sx, 48 + i * 56 + 19, 3, "#ffffff")
  const css = `.today{animation:t 1.4s steps(1) infinite}@keyframes t{50%{fill:#ffffff}}@media (prefers-reduced-motion: reduce){.today{animation:none}}`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(d.login)}'s activity: a pixel grid of the last year. Current streak ${sum.current} days, best streak ${sum.best} days, ${sum.total} contributions this year" shape-rendering="crispEdges"><style>${css}</style><rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="16" ${PANEL}/>
  ${pixelText("> ACTIVITY", gx, 22, 3, "#4ade80")}
  ${grid}${legend}
  ${stat("CURRENT STREAK", `${sum.current}D`, 0)}${stat("BEST STREAK", `${sum.best}D`, 1)}${stat("THIS YEAR", String(sum.total), 2)}</svg>`
}
