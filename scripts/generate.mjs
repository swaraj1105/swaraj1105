// Rebuilds everything in assets/ and the project grid in README.md from live GitHub data.
// Run by the workflow every day; run it by hand with `node scripts/generate.mjs` (add GITHUB_TOKEN for live data).
import { mkdirSync, writeFileSync, readFileSync, readdirSync, rmSync } from "node:fs"
import { roomSvg, profileSvg, statsSvg, headingSvg, badgeSvg, cardSvg, activitySvg } from "./render.mjs"
import { summarize } from "./calendar.mjs"
import { sample } from "./sample.mjs"

const LOGIN = process.env.PROFILE_LOGIN || "swaraj1105"
const TOKEN = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || ""
const MAX_CARDS = 6
const FEATURED = ["ghost-drop", "rippleit", "finance-ledger"] // always first, in this order, when they exist
// Used only when a GitHub repo does not have a description set yet.
const FALLBACK_DESCRIPTIONS = {
  rippleit: "Encrypted file sharing for a room. Files delete themselves on a timer.",
  "finance-ledger": "A private, multi-user finance ledger with CSV import, budgets and recurring payments.",
}

const COLORS = { TypeScript: "#3178c6", JavaScript: "#f1e05a", Python: "#3572a5", HTML: "#e34c26", CSS: "#563d7c", Java: "#b07219", Go: "#00add8", Rust: "#dea584", C: "#555555", "C++": "#f34b7d", Shell: "#89e051", Jupyter: "#da5b0b", "Jupyter Notebook": "#da5b0b" }

async function gh(path, body) {
  const res = await fetch(`https://api.github.com${path}`, {
    method: body ? "POST" : "GET",
    headers: { Authorization: `Bearer ${TOKEN}`, Accept: "application/vnd.github+json", "User-Agent": "profile-readme", ...(body ? { "Content-Type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!res.ok) throw new Error(`${path} -> ${res.status}`)
  return res.json()
}

const QUERY = `query($login:String!){
  user(login:$login){
    name bio location avatarUrl
    followers{totalCount}
    pullRequests{totalCount}
    repositories(ownerAffiliations:OWNER,privacy:PUBLIC,isFork:false,first:50,orderBy:{field:PUSHED_AT,direction:DESC}){
      totalCount
      nodes{name description stargazerCount url homepageUrl isArchived pushedAt primaryLanguage{name color}}
    }
    pinnedItems(first:6,types:REPOSITORY){nodes{... on Repository{name}}}
    contributionsCollection{
      totalCommitContributions
      contributionCalendar{weeks{contributionDays{contributionCount date}}}
    }
  }
}`

async function live() {
  const { data, errors } = await gh("/graphql", { query: QUERY, variables: { login: LOGIN } })
  if (errors || !data?.user) throw new Error("graphql: " + JSON.stringify(errors))
  const u = data.user
  const repos = u.repositories.nodes.filter((r) => !r.isArchived && r.name !== LOGIN)
  const pinned = u.pinnedItems.nodes.map((n) => n.name)
  const order = [...new Set([...FEATURED, ...pinned])].filter((n) => repos.some((r) => r.name === n))
  const rest = repos.filter((r) => !order.includes(r.name)).map((r) => r.name)
  const projects = [...order, ...rest].slice(0, MAX_CARDS).map((name) => {
    const r = repos.find((x) => x.name === name)
    const language = r.primaryLanguage?.name || ""
    return { name, description: r.description || FALLBACK_DESCRIPTIONS[name] || "", language, color: r.primaryLanguage?.color || COLORS[language] || "#8b93a7", stars: r.stargazerCount, url: r.url, homepage: r.homepageUrl || "" }
  })

  // latest commits across the most recently pushed repos, newest first
  const feed = []
  for (const r of repos.slice(0, 5)) {
    try {
      const list = await gh(`/repos/${LOGIN}/${r.name}/commits?author=${LOGIN}&per_page=6`)
      for (const c of list) feed.push({ sha: c.sha.slice(0, 7), text: `${r.name}: ${c.commit.message.split("\n")[0]}`, at: c.commit.author.date })
    } catch {}
  }
  feed.sort((a, b) => b.at.localeCompare(a.at))

  let avatar = null
  try {
    const img = await fetch(`https://github.com/${LOGIN}.png?size=96`)
    if (img.ok) avatar = `data:${img.headers.get("content-type") || "image/png"};base64,${Buffer.from(await img.arrayBuffer()).toString("base64")}`
  } catch {}

  const calendar = u.contributionsCollection.contributionCalendar.weeks.map((w) => w.contributionDays.map((c) => c.contributionCount))
  const lead = repos[0]?.name
  return {
    login: LOGIN,
    name: (u.name && u.name.trim()) || LOGIN,
    location: (u.location && u.location.trim()) || "",
    tagline: (u.bio && u.bio.trim()) || (lead ? `Full-stack TypeScript developer. Building ${lead} right now.` : "Full-stack developer."),
    followers: u.followers.totalCount,
    repoCount: u.repositories.totalCount,
    stars: repos.reduce((n, r) => n + r.stargazerCount, 0),
    commits: u.contributionsCollection.totalCommitContributions,
    prs: u.pullRequests.totalCount,
    calendar,
    bestStreak: summarize(calendar).best,
    statsNote: "commits: last 12 months",
    avatar,
    feed: feed.slice(0, 10),
    projects,
  }
}

let data
if (TOKEN) {
  try { data = await live(); console.log("Using live data for", LOGIN) } catch (e) { console.error("Live fetch failed, keeping previous pictures:", e.message); process.exit(process.env.CI ? 1 : 0) }
} else {
  data = { ...sample, login: LOGIN }
  console.log("No GITHUB_TOKEN, drawing from sample data")
}

mkdirSync("assets", { recursive: true })
for (const f of readdirSync("assets")) if (f.startsWith("card-")) rmSync(`assets/${f}`)
writeFileSync("assets/room.svg", roomSvg(data))
writeFileSync("assets/profile.svg", profileSvg(data))
writeFileSync("assets/stats.svg", statsSvg(data))
writeFileSync("assets/activity.svg", activitySvg(data))
writeFileSync("assets/projects.svg", headingSvg("PROJECTS"))
writeFileSync("assets/stack.svg", headingSvg("STACK"))
writeFileSync("assets/build.svg", headingSvg("HOW I BUILD"))
writeFileSync("assets/connect.svg", headingSvg("CONNECT"))
writeFileSync("assets/social-linkedin.svg", badgeSvg("linkedin", "LINKEDIN", "swaraj-patil"))
writeFileSync("assets/social-email.svg", badgeSvg("email", "EMAIL", "patilswaraj703@gmail.com"))
writeFileSync("assets/social-github.svg", badgeSvg("github", "GITHUB", LOGIN))
data.projects.forEach((p, i) => writeFileSync(`assets/card-${i + 1}.svg`, cardSvg(p)))

// README: static intro and outro stay as written; the project grid between the markers is rebuilt.
const start = "<!--projects:start-->", end = "<!--projects:end-->"
const readme = readFileSync("README.md", "utf8")
const cells = data.projects.map((p, i) => {
  const href = p.homepage || p.url || `https://github.com/${LOGIN}/${p.name}`
  return `<a href="${href}"><img src="assets/card-${i + 1}.svg" width="49%" alt="${p.name}"></a>`
})
const rows = []
for (let i = 0; i < cells.length; i += 2) {
  rows.push(`<p align="center">\n  ${cells[i]}${cells[i + 1] ? `\n  ${cells[i + 1]}` : ""}\n</p>`)
}
const grid = `${start}\n${rows.join("\n")}\n${end}`
const a = readme.indexOf(start), b = readme.indexOf(end)
if (a === -1 || b === -1) throw new Error("README.md is missing the projects markers")
writeFileSync("README.md", readme.slice(0, a) + grid + readme.slice(b + end.length))
console.log(`Wrote ${data.projects.length} cards`)
