# git-digest 📊

**What changed in your repo?** A CLI that generates human-readable summaries of git activity — contributors, commit types, hot files, and recent changes.

```bash
npx git-digest                    # Last 7 days
npx git-digest --since 30d        # Last 30 days  
npx git-digest --author sol       # Filter by author
npx git-digest --json             # JSON output
```

## Why?

Every developer wastes time reading commit logs to understand "what happened this week?" or "what did I ship this month?" `git-digest` gives you the answer in one command.

## Install

```bash
# Use directly
npx git-digest

# Or install globally
npm install -g git-digest
```

No dependencies. Pure git CLI output parsing.

## Usage

```
git-digest                    Last 7 days
git-digest --since 30d        Last 30 days
git-digest --since 2w         Last 2 weeks
git-digest --since 3m         Last 3 months
git-digest --since 2026-01-01 Since a specific date
git-digest --author sol       Filter to a specific author
git-digest --repo ./path      Analyze a different repo
git-digest --json             Output as JSON (for scripts/pipelines)
```

## What You Get

```
📊 git-digest — 7.days.ago → 2026-05-26
  ──────────────────────────────────────────────────

  47 commits · +2,340 −891 lines

  👥 Active Contributors
  ──────────────────────────────
  sol                  ██████████████████ 31 commits (+1,890 −420)
  callum               ████████           12 commits (+450 −471)
  kai                  ██                  4 commits (+0 −0)

  📝 What Happened
  ──────────────────────────────
  ✨ features (18)
     · Add persistent memory MCP server
     · Implement search with FTS5 ranking
     · Add scoped memories
  🐛 bugfixes (12)
     · Fix FTS index drift on update
     · Handle empty search results
  🔧 maintenance (9)
     · Bump dependencies
     · Update TypeScript config

  🔥 Most Changed Files
  ──────────────────────────────
  12x  src/index.ts  (+890 −340)
  8x   src/db.ts     (+340 −120)
  5x   README.md     (+89 −12)

  📋 Recent Commits
  ──────────────────────────────
  a1b2c3d 2026-05-26 sol             Add scoped memories
  e4f5g6h 2026-05-25 sol             Fix FTS index drift
  ...
```

## Commit Type Detection

Automatically categorizes commits by parsing the subject line:

| Pattern | Category |
|---------|----------|
| feat, add, implement, create | ✨ Features |
| fix, bug, patch, hotfix | 🐛 Bugfixes |
| refactor, clean, restructure | ♻️ Refactoring |
| test, spec | 🧪 Tests |
| doc, readme | 📄 Docs |
| perf, optim, speed | ⚡ Performance |
| chore, ci, build, deps | 🔧 Maintenance |
| style, format, lint | 💄 Style |

## JSON Output

Use `--json` for scripting, CI integration, or feeding into dashboards:

```bash
git-digest --json | jq '.activeAuthors[0]'
```

## Use Cases

- **Weekly standup prep** — what did I ship this week?
- **Code review triage** — what files are changing the most?
- **Team health** — who's contributing, who's burning out?
- **Release notes** — what went into this release?
- **CI/CD integration** — generate digests on merge to main

## License

MIT
