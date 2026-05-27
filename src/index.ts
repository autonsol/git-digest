/**
 * git-digest — Git repo analytics in your terminal
 *
 * Usage:
 *   git-digest                    # Last 7 days
 *   git-digest --since 30d        # Last 30 days
 *   git-digest --since 2026-01-01 # Since a date
 *   git-digest --author sol       # Filter by author
 *   git-digest --json             # JSON output
 */

import { execSync } from "child_process";
import { formatDigest } from "./format.js";
import { jsonDigest } from "./json.js";

export interface Commit {
  hash: string;
  author: string;
  date: string;
  subject: string;
  body: string;
  files: FileChange[];
  insertions: number;
  deletions: number;
}

export interface FileChange {
  file: string;
  insertions: number;
  deletions: number;
  binary: boolean;
}

export interface Digest {
  period: { since: string; until: string };
  totalCommits: number;
  totalInsertions: number;
  totalDeletions: number;
  activeAuthors: { name: string; commits: number; insertions: number; deletions: number }[];
  hotFiles: { file: string; changes: number; insertions: number; deletions: number }[];
  commitTypes: { type: string; count: number; examples: string[] }[];
  commits: Commit[];
}

function parseArgs(args: string[]): {
  since: string;
  author?: string;
  json: boolean;
  repo?: string;
} {
  const result = { since: "7.days.ago", json: false, author: undefined, repo: undefined } as any;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--since" && args[i + 1]) {
      const val = args[++i];
      // Parse shorthand like "30d" or "2w"
      const match = val.match(/^(\d+)(d|w|m|y)$/);
      if (match) {
        const n = parseInt(match[1]);
        const unit = { d: "days", w: "weeks", m: "months", y: "years" }[match[2]];
        result.since = `${n}.${unit}.ago`;
      } else if (val.match(/^\d{4}-\d{2}-\d{2}$/)) {
        result.since = val;
      } else {
        result.since = val;
      }
    } else if (args[i] === "--author" && args[i + 1]) {
      result.author = args[++i];
    } else if (args[i] === "--json") {
      result.json = true;
    } else if (args[i] === "--repo" && args[i + 1]) {
      result.repo = args[++i];
    } else if (args[i] === "--help" || args[i] === "-h") {
      console.log(`git-digest — What changed in your repo

Usage:
  git-digest                    Last 7 days
  git-digest --since 30d        Last 30 days
  git-digest --since 2w         Last 2 weeks
  git-digest --since 2026-01-01 Since a specific date
  git-digest --author sol       Filter by author
  git-digest --repo ./path      Analyze a different repo
  git-digest --json             Output as JSON

Options:
  --since <period>    Time period (7d, 30d, 2w, 3m, 1y, or YYYY-MM-DD)
  --author <name>     Filter to a specific author
  --repo <path>       Path to git repo (default: current directory)
  --json              Output as JSON
  -h, --help          Show this help
`);
      process.exit(0);
    }
  }
  return result;
}

function runGit(cmd: string, cwd?: string): string {
  try {
    return execSync(`git ${cmd}`, {
      encoding: "utf-8",
      maxBuffer: 50 * 1024 * 1024,
      cwd: cwd || process.cwd(),
      stdio: ["pipe", "pipe", "pipe"],
    }).trim();
  } catch {
    return "";
  }
}

function getCommits(since: string, authorFilter?: string, cwd?: string): Commit[] {
  const authorArg = authorFilter ? `--author=${authorFilter}` : "";
  const log = runGit(
    `log --since="${since}" --format="__COMMIT__%H%n%an%n%aI%n%s%n%b---END---" ${authorArg} --no-merges`,
    cwd
  );

  if (!log) return [];

  const commits: Commit[] = [];
  const entries = log.split("__COMMIT__").filter((e) => e.trim());

  for (const entry of entries) {
    const lines = entry.split("\n");
    const hash = lines[0].trim();
    const author = lines[1].trim();
    const date = lines[2].trim();
    const subject = lines[3].trim();
    const body = lines.slice(4).join("\n").replace(/---END---$/, "").trim();

    // Get file stats for this commit
    const statOutput = runGit(`show --stat --format="" ${hash}`, cwd);
    const files: FileChange[] = [];
    let totalIns = 0;
    let totalDel = 0;

    if (statOutput) {
      const statLines = statOutput.split("\n");
      for (const line of statLines) {
        const fileMatch = line.match(/^\s+(.+?)\s+\|\s+(\d+)\s([+-]+)/);
        if (fileMatch) {
          const file = fileMatch[1].trim();
          const changes = parseInt(fileMatch[2]);
          const plus = (fileMatch[3].match(/\+/g) || []).length;
          const minus = (fileMatch[3].match(/-/g) || []).length;
          files.push({ file, insertions: plus, deletions: minus, binary: false });
          totalIns += plus;
          totalDel += minus;
        }
        // Binary files
        const binMatch = line.match(/^\s+(.+?)\s+\|\s+Bin/);
        if (binMatch) {
          files.push({ file: binMatch[1].trim(), insertions: 0, deletions: 0, binary: true });
        }
      }
    }

    commits.push({
      hash,
      author,
      date,
      subject,
      body,
      files,
      insertions: totalIns,
      deletions: totalDel,
    });
  }

  return commits;
}

function analyze(commits: Commit[], since: string): Digest {
  // Active authors
  const authorMap = new Map<string, { commits: number; insertions: number; deletions: number }>();
  for (const c of commits) {
    const existing = authorMap.get(c.author) || { commits: 0, insertions: 0, deletions: 0 };
    existing.commits++;
    existing.insertions += c.insertions;
    existing.deletions += c.deletions;
    authorMap.set(c.author, existing);
  }
  const activeAuthors = [...authorMap.entries()]
    .map(([name, stats]) => ({ name, ...stats }))
    .sort((a, b) => b.commits - a.commits);

  // Hot files
  const fileMap = new Map<string, { changes: number; insertions: number; deletions: number }>();
  for (const c of commits) {
    for (const f of c.files) {
      const existing = fileMap.get(f.file) || { changes: 0, insertions: 0, deletions: 0 };
      existing.changes++;
      existing.insertions += f.insertions;
      existing.deletions += f.deletions;
      fileMap.set(f.file, existing);
    }
  }
  const hotFiles = [...fileMap.entries()]
    .map(([file, stats]) => ({ file, ...stats }))
    .sort((a, b) => b.changes - a.changes)
    .slice(0, 20);

  // Commit type categorization
  const typeMap = new Map<string, { count: number; examples: string[] }>();
  for (const c of commits) {
    let type = "other";
    const subj = c.subject.toLowerCase();
    if (/^(feat|add|implement|create|new)/.test(subj)) type = "features";
    else if (/^(fix|bug|patch|hotfix|resolve)/.test(subj)) type = "bugfixes";
    else if (/^(refactor|clean|restructure|reorg)/.test(subj)) type = "refactoring";
    else if (/^(test|spec)/.test(subj)) type = "tests";
    else if (/^(doc|readme|comment)/.test(subj)) type = "docs";
    else if (/^(perf|optim|speed|fast)/.test(subj)) type = "performance";
    else if (/^(chore|ci|build|deps|bump)/.test(subj)) type = "maintenance";
    else if (/^(style|format|lint)/.test(subj)) type = "style";

    const existing = typeMap.get(type) || { count: 0, examples: [] };
    existing.count++;
    if (existing.examples.length < 3) existing.examples.push(c.subject);
    typeMap.set(type, existing);
  }
  const commitTypes = [...typeMap.entries()]
    .map(([type, data]) => ({ type, ...data }))
    .sort((a, b) => b.count - a.count);

  const totalInsertions = commits.reduce((sum, c) => sum + c.insertions, 0);
  const totalDeletions = commits.reduce((sum, c) => sum + c.deletions, 0);

  return {
    period: { since, until: new Date().toISOString().split("T")[0] },
    totalCommits: commits.length,
    totalInsertions,
    totalDeletions,
    activeAuthors,
    hotFiles,
    commitTypes,
    commits,
  };
}

// ─── Main ─────────────────────────────────────────────────────────────

const args = process.argv.slice(2);
const opts = parseArgs(args);

// Verify we're in a git repo
const gitCheck = runGit("rev-parse --is-inside-work-tree", opts.repo);
if (gitCheck !== "true") {
  console.error("Error: not a git repository. Run from inside a repo or use --repo <path>.");
  process.exit(1);
}

const commits = getCommits(opts.since, opts.author, opts.repo);

if (commits.length === 0) {
  console.log("No commits found in the specified period.");
  process.exit(0);
}

const digest = analyze(commits, opts.since);

if (opts.json) {
  console.log(jsonDigest(digest));
} else {
  console.log(formatDigest(digest));
}
