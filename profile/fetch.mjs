import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const configPath = path.join(__dirname, "config.json");
const outDir = path.join(__dirname, "data");
const outPath = path.join(outDir, "github.json");

const token = process.env.GITHUB_TOKEN;
if (!token) {
  console.log("No GITHUB_TOKEN provided; skipping live fetch (render.mjs will use sample data).");
  process.exit(0);
}

const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
const username = config.username;

const query = `
query($login: String!) {
  user(login: $login) {
    login
    followers {
      totalCount
    }
    contributionsCollection {
      totalCommitContributions
      totalPullRequestContributions
      totalIssueContributions
      restrictedContributionsCount
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
            contributionLevel
          }
        }
      }
    }
    repositories(first: 100, ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC, orderBy: { field: UPDATED_AT, direction: DESC }) {
      totalCount
      nodes {
        name
        stargazerCount
        languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
          edges {
            size
            node {
              name
            }
          }
        }
      }
    }
  }
}
`;

const res = await fetch("https://api.github.com/graphql", {
  method: "POST",
  headers: {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
    "User-Agent": `${username}-profile-cards`,
  },
  body: JSON.stringify({ query, variables: { login: username } }),
});

if (!res.ok) {
  const txt = await res.text();
  throw new Error(`GitHub GraphQL error ${res.status}: ${txt}`);
}

const json = await res.json();
if (json.errors) {
  throw new Error(`GitHub GraphQL errors: ${JSON.stringify(json.errors)}`);
}

const user = json.data?.user;
if (!user) {
  throw new Error(`User "${username}" not found.`);
}

const cc = user.contributionsCollection;
const cal = cc.contributionCalendar;

let stars = 0;
const langMap = new Map();
for (const repo of user.repositories.nodes || []) {
  stars += repo.stargazerCount || 0;
  for (const edge of repo.languages?.edges || []) {
    const name = edge.node?.name;
    if (!name) continue;
    langMap.set(name, (langMap.get(name) || 0) + (edge.size || 0));
  }
}

const totalLangBytes = [...langMap.values()].reduce((a, b) => a + b, 0);
const languages = [...langMap.entries()]
  .sort((a, b) => b[1] - a[1])
  .map(([name, size]) => ({
    name,
    size,
    percent: totalLangBytes > 0 ? (size / totalLangBytes) * 100 : 0,
  }));

const levelMap = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
};

const weeks = (cal.weeks || []).map((w) =>
  (w.contributionDays || []).map((d) => ({
    date: d.date,
    count: d.contributionCount,
    level: levelMap[d.contributionLevel] ?? 0,
  }))
);

const payload = {
  fetchedAt: new Date().toISOString(),
  username: user.login,
  stats: {
    commits: (cc.totalCommitContributions || 0) + (cc.restrictedContributionsCount || 0),
    prs: cc.totalPullRequestContributions || 0,
    issues: cc.totalIssueContributions || 0,
    stars,
    repos: user.repositories.totalCount || 0,
    followers: user.followers?.totalCount || 0,
  },
  languages,
  calendar: {
    totalContributions: cal.totalContributions || 0,
    weeks,
  },
};

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(payload, null, 2) + "\n", "utf8");
console.log(`Saved live GitHub data for ${username} to ${outPath}`);
