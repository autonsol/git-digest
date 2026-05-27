import type { Digest } from "./index.js";

export function formatDigest(d: Digest): string {
  const lines: string[] = [];

  // Header
  lines.push("");
  lines.push(`  📊 git-digest — ${d.period.since} → ${d.period.until}`);
  lines.push(`  ${"─".repeat(50)}`);
  lines.push("");

  // Overview
  lines.push(`  ${d.totalCommits} commits · +${d.totalInsertions.toLocaleString()} −${d.totalDeletions.toLocaleString()} lines`);
  lines.push("");

  // Active authors
  if (d.activeAuthors.length > 0) {
    lines.push("  👥 Active Contributors");
    lines.push(`  ${"─".repeat(30)}`);
    for (const a of d.activeAuthors.slice(0, 10)) {
      const bar = "█".repeat(Math.min(Math.ceil(a.commits / d.totalCommits * 20), 20));
      lines.push(`  ${a.name.padEnd(20)} ${bar} ${a.commits} commits (+${a.insertions} −${a.deletions})`);
    }
    lines.push("");
  }

  // Commit types
  if (d.commitTypes.length > 0) {
    lines.push("  📝 What Happened");
    lines.push(`  ${"─".repeat(30)}`);
    for (const t of d.commitTypes) {
      const emoji: Record<string, string> = {
        features: "✨",
        bugfixes: "🐛",
        refactoring: "♻️",
        tests: "🧪",
        docs: "📄",
        performance: "⚡",
        maintenance: "🔧",
        style: "💄",
        other: "📦",
      };
      lines.push(`  ${emoji[t.type] || "📦"} ${t.type} (${t.count})`);
      for (const ex of t.examples) {
        lines.push(`     · ${ex}`);
      }
    }
    lines.push("");
  }

  // Hot files
  if (d.hotFiles.length > 0) {
    lines.push("  🔥 Most Changed Files");
    lines.push(`  ${"─".repeat(30)}`);
    for (const f of d.hotFiles.slice(0, 10)) {
      lines.push(`  ${f.changes}x  ${f.file}  (+${f.insertions} −${f.deletions})`);
    }
    lines.push("");
  }

  // Recent commits
  lines.push("  📋 Recent Commits");
  lines.push(`  ${"─".repeat(30)}`);
  for (const c of d.commits.slice(0, 15)) {
    const shortHash = c.hash.slice(0, 7);
    const shortDate = c.date.split("T")[0];
    lines.push(`  ${shortHash} ${shortDate} ${c.author.padEnd(15)} ${c.subject}`);
  }
  lines.push("");

  return lines.join("\n");
}
