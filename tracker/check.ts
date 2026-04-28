#!/usr/bin/env tsx
// Tracker check: validates ticket files, detects file-edit conflicts among
// active tickets, prints a status report.
//
// Run with: pnpm tracker:check
//
// Exit codes:
//   0 — clean
//   1 — validation errors (bad frontmatter, unknown milestone, duplicate id)
//   2 — file-edit conflicts among active tickets (do not parallelize)

import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join, basename } from "node:path";

type Status = "backlog" | "active" | "done" | "abandoned";

type Ticket = {
  path: string;
  id: string;
  milestone: string;
  status: Status;
  created: string;
  files: { edit: string[]; read: string[] };
};

const TRACKER_DIR = join(process.cwd(), "tracker");
const TICKETS_DIR = join(TRACKER_DIR, "tickets");
const MILESTONES_DIR = join(TRACKER_DIR, "milestones");

const VALID_STATUSES: Status[] = ["backlog", "active", "done", "abandoned"];

// ---------- frontmatter parser (intentionally limited) ----------
// Handles: `key: value`, `key:` followed by indented `- list` or `key: value`
// sub-entries. One level of nesting. No quoting except simple "..." or '...'.
// This is not a YAML parser; it is a check that the frontmatter we control
// stays inside the small grammar we use.

function parseFrontmatter(text: string): Record<string, unknown> {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) throw new Error("missing frontmatter");
  const body = match[1];
  const lines = body.split(/\r?\n/);
  const result: Record<string, unknown> = {};
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim() || line.trimStart().startsWith("#")) {
      i++;
      continue;
    }
    const kv = line.match(/^([A-Za-z_][\w-]*):\s*(.*)$/);
    if (!kv) throw new Error(`invalid line: ${line}`);
    const key = kv[1];
    const valueRaw = kv[2];
    if (valueRaw.length > 0) {
      result[key] = parseScalar(valueRaw);
      i++;
      continue;
    }
    i++;
    const indented: string[] = [];
    while (i < lines.length && /^\s+\S/.test(lines[i])) {
      indented.push(lines[i]);
      i++;
    }
    if (indented.length === 0) {
      result[key] = null;
      continue;
    }
    const isList = indented.every((l) => /^\s*-\s/.test(l));
    if (isList) {
      result[key] = indented.map((l) => parseScalar(l.replace(/^\s*-\s/, "")));
      continue;
    }
    const sub: Record<string, unknown> = {};
    let j = 0;
    while (j < indented.length) {
      const subLine = indented[j];
      const subKv = subLine.match(/^\s+([A-Za-z_][\w-]*):\s*(.*)$/);
      if (!subKv) throw new Error(`invalid sub-line: ${subLine}`);
      const subKey = subKv[1];
      const subVal = subKv[2];
      if (subVal.length > 0) {
        sub[subKey] = parseScalar(subVal);
        j++;
        continue;
      }
      j++;
      const items: string[] = [];
      while (j < indented.length && /^\s+-\s/.test(indented[j])) {
        items.push(parseScalar(indented[j].replace(/^\s+-\s/, "")));
        j++;
      }
      sub[subKey] = items;
    }
    result[key] = sub;
  }
  return result;
}

function parseScalar(raw: string): string {
  const v = raw.trim();
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
    return v.slice(1, -1);
  }
  return v;
}

// ---------- loaders ----------

function loadTickets(): Ticket[] {
  if (!existsSync(TICKETS_DIR)) return [];
  const tickets: Ticket[] = [];
  for (const entry of readdirSync(TICKETS_DIR)) {
    if (!entry.endsWith(".md") || entry === "README.md") continue;
    const path = join(TICKETS_DIR, entry);
    const text = readFileSync(path, "utf8");
    let fm: Record<string, unknown>;
    try {
      fm = parseFrontmatter(text);
    } catch (e) {
      throw new Error(`${entry}: ${(e as Error).message}`);
    }
    const id = String(fm.id ?? "");
    const milestone = String(fm.milestone ?? "");
    const status = String(fm.status ?? "") as Status;
    const created = String(fm.created ?? "");
    const filesObj = (fm.files as Record<string, unknown>) ?? {};
    const edit = (filesObj.edit as string[] | undefined) ?? [];
    const read = (filesObj.read as string[] | undefined) ?? [];
    tickets.push({ path, id, milestone, status, created, files: { edit, read } });
  }
  return tickets.sort((a, b) => a.id.localeCompare(b.id));
}

function loadMilestoneIds(): Set<string> {
  const ids = new Set<string>();
  if (!existsSync(MILESTONES_DIR)) return ids;
  for (const entry of readdirSync(MILESTONES_DIR)) {
    const m = entry.match(/^(M\d{2})-/);
    if (m) ids.add(m[1]);
  }
  return ids;
}

// ---------- validation ----------

function validate(tickets: Ticket[], milestoneIds: Set<string>): string[] {
  const errors: string[] = [];
  const seenIds = new Set<string>();
  for (const t of tickets) {
    const where = basename(t.path);
    if (!/^T\d{4}$/.test(t.id)) errors.push(`${where}: invalid id "${t.id}" (expected T#### )`);
    if (seenIds.has(t.id)) errors.push(`${where}: duplicate id ${t.id}`);
    seenIds.add(t.id);
    if (!VALID_STATUSES.includes(t.status))
      errors.push(`${where}: invalid status "${t.status}" (expected one of ${VALID_STATUSES.join("|")})`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(t.created))
      errors.push(`${where}: invalid created "${t.created}" (expected YYYY-MM-DD)`);
    if (!milestoneIds.has(t.milestone))
      errors.push(`${where}: milestone "${t.milestone}" has no doc in tracker/milestones/`);
  }
  return errors;
}

function detectConflicts(tickets: Ticket[]): Map<string, string[]> {
  const conflicts = new Map<string, string[]>();
  const claims = new Map<string, string[]>();
  for (const t of tickets.filter((x) => x.status === "active")) {
    for (const f of t.files.edit) {
      const list = claims.get(f) ?? [];
      list.push(t.id);
      claims.set(f, list);
    }
  }
  for (const [file, ids] of claims) {
    if (ids.length > 1) conflicts.set(file, ids);
  }
  return conflicts;
}

// ---------- report ----------

function titleFromPath(p: string): string {
  return basename(p)
    .replace(/^T\d+-/, "")
    .replace(/\.md$/, "")
    .replace(/-/g, " ");
}

function report(tickets: Ticket[]): void {
  const byStatus = (s: Status) => tickets.filter((t) => t.status === s);
  const byMilestone = (ms: string) => tickets.filter((t) => t.milestone === ms);
  const milestones = Array.from(new Set(tickets.map((t) => t.milestone))).sort();

  const counts = {
    active: byStatus("active").length,
    backlog: byStatus("backlog").length,
    done: byStatus("done").length,
    abandoned: byStatus("abandoned").length,
  };

  console.log(`\nTracker — ${tickets.length} ticket${tickets.length === 1 ? "" : "s"}`);
  console.log(
    `  active: ${counts.active}  backlog: ${counts.backlog}  done: ${counts.done}  abandoned: ${counts.abandoned}`,
  );

  for (const m of milestones) {
    const ms = byMilestone(m);
    const open = ms.filter((t) => t.status === "active" || t.status === "backlog").length;
    const done = ms.filter((t) => t.status === "done").length;
    if (ms.length === 0) continue;
    const banner = open === 0 ? `${m} (complete: ${done}/${ms.length})` : `${m} (${done}/${ms.length})`;
    console.log(`\n  ${banner}`);
    for (const t of ms) {
      const marker =
        t.status === "active" ? "▶" : t.status === "backlog" ? "·" : t.status === "done" ? "✓" : "✗";
      console.log(`    ${marker} ${t.id}  ${titleFromPath(t.path)}`);
    }
  }
}

// ---------- main ----------

function main(): void {
  const milestoneIds = loadMilestoneIds();
  const tickets = loadTickets();
  const errors = validate(tickets, milestoneIds);
  const conflicts = detectConflicts(tickets);

  report(tickets);

  if (errors.length > 0) {
    console.error(`\n  validation errors:`);
    for (const e of errors) console.error(`    ${e}`);
  }

  if (conflicts.size > 0) {
    console.error(`\n  file-edit conflicts among active tickets:`);
    for (const [file, ids] of conflicts) {
      console.error(`    ${file}  claimed by: ${ids.join(", ")}`);
    }
  }

  if (errors.length > 0) process.exit(1);
  if (conflicts.size > 0) process.exit(2);
  console.log(`\n  clean — safe to parallelize active tickets.\n`);
}

main();
