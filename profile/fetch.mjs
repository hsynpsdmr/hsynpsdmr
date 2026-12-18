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

// Account fields. Repo names are deliberately never requested, so private repo
// names can never end up in github.json, the logs or any SVG.
const accountFields = (repoPrivacy) => `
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
    repositories(first: 100, after: $after, ownerAffiliations: OWNER, isFork: false${repoPrivacy}, orderBy: { field: UPDATED_AT, direction: DESC }) {
      totalCount
      pageInfo {
        hasNextPage
        endCursor
      }
      nodes {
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
    }`;

// Used with a personal access token (PROFILE_STATS_TOKEN): viewer is the token
// owner, so private contributions and private owned repos are included.
const viewerQuery = (repoPrivacy) => `
query($after: String) {
  viewer {${accountFields(repoPrivacy)}
  }
}
`;

// Used with the default Actions GITHUB_TOKEN (public data only).
const userQuery = `
query($login: String!, $after: String) {
  user(login: $login) {${accountFields(", privacy: PUBLIC")}
  }
}
`;

async function graphql(query, variables) {
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": `${username}-profile-cards`,
    },
    body: JSON.stringify({ query, variables }),
  });
  const txt = await res.text();
  let json = null;
  try {
    json = JSON.parse(txt);
  } catch {
    json = null;
  }
  return { ok: res.ok, status: res.status, json, txt };
}

// Decide whether the token belongs to the profile owner (a user PAT).
let mode = "public";
let repoPrivacy = ", privacy: PUBLIC";
{
  const probe = await graphql(`query { viewer { login } }`, {});
  const viewerLogin = probe.json?.data?.viewer?.login;
  if (viewerLogin && viewerLogin.toLowerCase() === username.toLowerCase()) {
    mode = "private";
    repoPrivacy = ""; // public + private owned repos
    console.log("Authenticated as the profile owner; including private contributions and private repos (counts only).");
  } else if (viewerLogin) {
    console.log("Token belongs to a different account; using public data only.");
  } else {
    console.log("Viewer is not available for this token (default Actions token); using public data only.");
  }
}

async function fetchPage(after) {
  if (mode === "private") {
    const r = await graphql(viewerQuery(repoPrivacy), { after });
    if (r.ok && r.json?.data?.viewer && !r.json.errors) return r.json.data.viewer;
    console.log("Private query failed; falling back to public data only.");
    mode = "public";
  }
  const r = await graphql(userQuery, { login: username, after });
  if (!r.ok) throw new Error(`GitHub GraphQL error ${r.status}: ${r.txt}`);
  if (r.json?.errors) throw new Error(`GitHub GraphQL errors: ${JSON.stringify(r.json.errors)}`);
  const user = r.json?.data?.user;
  if (!user) throw new Error(`User "${username}" not found.`);
  return user;
}

const first = await fetchPage(null);
const account = first;
const repoNodes = [...(first.repositories.nodes || [])];
let repoTotal = first.repositories.totalCount || 0;
let pageInfo = first.repositories.pageInfo;
let guard = 0;
while (pageInfo?.hasNextPage && guard < 20) {
  const next = await fetchPage(pageInfo.endCursor);
  repoNodes.push(...(next.repositories.nodes || []));
  pageInfo = next.repositories.pageInfo;
  guard++;
}

const cc = account.contributionsCollection;
const cal = cc.contributionCalendar;

let stars = 0;
const langMap = new Map();
for (const repo of repoNodes) {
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
  username: account.login,
  stats: {
    commits: (cc.totalCommitContributions || 0) + (cc.restrictedContributionsCount || 0),
    prs: cc.totalPullRequestContributions || 0,
    issues: cc.totalIssueContributions || 0,
    stars,
    repos: repoTotal || repoNodes.length,
    followers: account.followers?.totalCount || 0,
  },
  languages,
  calendar: {
    totalContributions: cal.totalContributions || 0,
    weeks,
  },
};

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(payload, null, 2) + "\n", "utf8");
console.log(`Saved live GitHub data for ${account.login} to ${outPath} (mode=${mode}, repos=${payload.stats.repos})`);
