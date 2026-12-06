#!/usr/bin/env node
// Converts the private CCF item bank (Markdown, aenix-org/certification:
// deliverables/exam/ccf-items-*.md) into the bank.json format that src/bank.js reads.
//
// The script contains no questions. Usage:
//   node tools/convert-bank.mjs ccf-items-d1-d3.md ccf-items-d4-d7.md > /secure/path/bank.json
// Write the output outside this repository: the bank must never be committed.
//
// Item format in the source:
//   ### CCF-D1-001
//   **Type:** single | multiple-select | scenario
//   **Stem:** ...            (may continue on following lines until the first option)
//   - A. option text
//   **Answer:** B            (or "A, C")
//   **Rationale:** ...
//   **Domain/Lesson:** D1 / M1.1
//   **Version-sensitive:** no
//   **Difficulty:** E | M | H
// Exit code 1 if any item fails to parse; problems are listed on stderr.
import fs from "node:fs";
import { fileURLToPath } from "node:url";

export function parseBank(markdown, source = "input") {
  const items = [], errors = [];
  const blocks = markdown.split(/^### (?=CCF-)/m).slice(1);
  for (const block of blocks) {
    const lines = block.split("\n");
    const id = lines[0].trim();
    const it = { id, options: [] };
    let field = null;
    for (const raw of lines.slice(1)) {
      const line = raw.replace(/\s+$/, "");
      if (/^(---|## )/.test(line)) break;                     // end of item / next section
      const f = line.match(/^\*\*([A-Za-z/ -]+):\*\*\s*(.*)$/);
      const o = line.match(/^- ([A-H])\.\s+(.*)$/);
      if (f) { field = f[1].toLowerCase(); it[field] = f[2]; continue; }
      if (o) { field = "option"; it.options.push({ key: o[1], text: o[2] }); continue; }
      if (!line.trim()) continue;
      if (field === "option") it.options[it.options.length - 1].text += " " + line.trim();
      else if (field) it[field] += (it[field] ? "\n" : "") + line.trim();
    }
    const problems = [];
    const type = (it.type || "").trim();
    const answer = (it.answer || "").replace(/[\s,]/g, "").toUpperCase();
    const dm = (it["domain/lesson"] || "").match(/^(D[1-7])\b\s*(?:\/\s*(.+))?/);
    const diff = (it.difficulty || "").trim().toUpperCase();
    if (!/^CCF-D[1-7]-\d{3}$/.test(id)) problems.push("bad id");
    if (!it.stem) problems.push("no stem");
    if (it.options.length < 2) problems.push("fewer than two options");
    if (!/^[A-H]+$/.test(answer)) problems.push("no answer");
    const keys = new Set(it.options.map((x) => x.key));
    if ([...answer].some((k) => !keys.has(k))) problems.push("answer key not among options");
    if (new Set(answer).size !== answer.length) problems.push("duplicate answer key");
    if (!["single", "multiple-select", "scenario"].includes(type)) problems.push(`unknown type "${type}"`);
    if (type === "multiple-select" && answer.length < 2) problems.push("multiple-select with one answer");
    if (type !== "multiple-select" && answer.length !== 1) problems.push("single-answer item with several answers");
    if (!dm) problems.push("no domain");
    else if (!id.startsWith(`CCF-${dm[1]}-`)) problems.push("domain does not match id");
    if (!["E", "M", "H"].includes(diff)) problems.push("no difficulty");
    if (problems.length) { errors.push({ id, source, problems }); continue; }
    items.push({
      id, domain: dm[1], lesson: dm[2] ? dm[2].trim() : null, type, difficulty: diff,
      stem: it.stem.trim(), options: it.options.map((x) => ({ key: x.key, text: x.text.trim() })),
      answer: [...answer].sort().join(""),
      version_sensitive: /^yes/i.test((it["version-sensitive"] || "").trim()),
      rationale: (it.rationale || "").trim() || null,
    });
  }
  return { items, errors };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(process.argv[1])) {
  const files = process.argv.slice(2);
  if (!files.length) { console.error("usage: convert-bank.mjs <items.md>... > bank.json"); process.exit(2); }
  const all = [], errs = [];
  for (const f of files) {
    const { items, errors } = parseBank(fs.readFileSync(f, "utf8"), f);
    all.push(...items); errs.push(...errors);
  }
  const ids = new Set();
  for (const q of all) {
    if (ids.has(q.id)) errs.push({ id: q.id, problems: ["duplicate id"] });
    ids.add(q.id);
  }
  process.stdout.write(JSON.stringify(all, null, 1) + "\n");
  for (const e of errs) console.error(`FAILED ${e.id}${e.source ? ` (${e.source})` : ""}: ${e.problems.join("; ")}`);
  console.error(`parsed ${all.length} items, ${errs.length} failed`);
  process.exit(errs.length ? 1 : 0);
}
