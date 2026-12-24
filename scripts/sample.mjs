// Stand-in data so the pictures can be drawn and checked without a network. The workflow replaces all of it.
// A made-up year of activity so the grid can be drawn without a network: 52 full weeks plus Sunday to Thursday.
function sampleCalendar() {
  let a = 1105
  const rnd = () => ((a = (Math.imul(a, 1664525) + 1013904223) >>> 0) / 4294967296)
  const days = Array.from({ length: 369 }, () => (rnd() < 0.12 ? 1 + Math.floor(rnd() * 5) : 0))
  for (let i = 369 - 7; i < 369; i++) days[i] = 1 + Math.floor(rnd() * 8) // current streak: last 7 days
  days[369 - 8] = 0
  for (let i = 369 - 40; i < 369 - 26; i++) days[i] = 1 + Math.floor(rnd() * 6) // an older 14-day run
  days[369 - 41] = 0; days[369 - 26] = 0
  const weeks = []
  for (let i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i + 7))
  return weeks
}

export const sample = {
  calendar: sampleCalendar(),
  login: "swaraj1105",
  name: "Swaraj Patil",
  location: "Mumbai",
  tagline: "Full-stack TypeScript developer. Building rippleit right now.",
  followers: 0, repoCount: 7, stars: 0, commits: 337, prs: 61, bestStreak: 14,
  statsNote: "last 12 months",
  avatar: null,
  feed: [
    { sha: "05a50d6", text: "rippleit: Merge pull request #17" },
    { sha: "0979e70", text: "rippleit: New favicon: the RippleIt rings" },
    { sha: "0fd5687", text: "rippleit: Upload big files in 32 MB parts" },
    { sha: "1d40f19", text: "ghost-drop: Merge pull request #14" },
    { sha: "94c6caa", text: "ghost-drop: Faster sending: read the file" },
    { sha: "462b30d", text: "rippleit: Merge pull request #15" },
    { sha: "ee430bf", text: "rippleit: Large files up to 4 GB" },
    { sha: "020bb50", text: "ghost-drop: Merge pull request #13" },
  ],
  projects: [
    { name: "ghost-drop", description: "Send files straight from one device to another with a six-digit code. No account, no cloud.", language: "TypeScript", color: "#3178c6", stars: 0 },
    { name: "rippleit", description: "Share files with a whole room. Encrypted in your browser, each file deleted when its timer ends.", language: "TypeScript", color: "#3178c6", stars: 0 },
    { name: "finance-ledger", description: "A private, multi-user finance ledger with CSV import, budgets and recurring payments.", language: "TypeScript", color: "#3178c6", stars: 0 },
    { name: "venuevista", description: "Curated event and wedding venue discovery, side-by-side comparison, budget estimation.", language: "TypeScript", color: "#3178c6", stars: 0 },
    { name: "duosync", description: "Real-time synchronized Spotify listening for two people.", language: "TypeScript", color: "#3178c6", stars: 0 },
    { name: "attendance-app", description: "A project in progress.", language: "TypeScript", color: "#3178c6", stars: 0 },
    { name: "metagenomic-dashboard", description: "A project in progress.", language: "TypeScript", color: "#3178c6", stars: 0 },
  ],
}
