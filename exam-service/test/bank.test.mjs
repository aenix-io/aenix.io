import test from "node:test";
import assert from "node:assert/strict";
import { buildForm, WEIGHTS, DIFFICULTY, MULTI_SELECT } from "../src/bank.js";
import { parseBank } from "../tools/convert-bank.mjs";

// Synthetic bank with the real bank's shape: 150 items, same per-domain sizes.
function synthBank() {
  const sizes = { D1: 38, D2: 30, D3: 22, D4: 15, D5: 15, D6: 15, D7: 15 };
  const bank = [];
  for (const [d, n] of Object.entries(sizes))
    for (let i = 0; i < n; i++)
      bank.push({ id: `${d}-${i}`, domain: d, difficulty: "EEEMMMMMHH"[i % 10],
        answer: i % 7 === 0 ? "AB" : "A", options: [{ key: "A", text: "a" }, { key: "B", text: "b" }] });
  return bank;
}

test("buildForm meets domain, difficulty and multi-select quotas and prefers unseen items", () => {
  const bank = synthBank();
  let seen = [];
  for (let attempt = 0; attempt < 3; attempt++) {
    const form = buildForm(bank, seen, 1000 + attempt);
    const count = (f) => form.reduce((m, q) => ((m[f(q)] = (m[f(q)] || 0) + 1), m), {});
    assert.equal(new Set(form.map((q) => q.id)).size, 60);
    assert.deepEqual(count((q) => q.domain), WEIGHTS);
    assert.deepEqual(count((q) => q.difficulty), DIFFICULTY);
    assert.equal(form.filter((q) => q.answer.length > 1).length, MULTI_SELECT);
    if (attempt === 1) assert.ok(form.filter((q) => seen.includes(q.id)).length <= 10, "unseen items come first");
    seen = [...new Set([...seen, ...form.map((q) => q.id)])];
  }
});

test("buildForm falls back to domain weights when quotas cannot be met", () => {
  const bank = synthBank().map((q) => ({ ...q, difficulty: "E" }));
  const form = buildForm(bank, [], 7);
  assert.equal(form.length, 60);
});

test("converter parses items and reports broken ones", () => {
  const md = [
    "# header", "", "### CCF-D1-001", "**Type:** single", "**Stem:** Which layer", "runs the OS?",
    "- A. Kubernetes", "- B. Talos Linux", "**Answer:** B", "**Rationale:** r", "**Domain/Lesson:** D1 / M1.1",
    "**Version-sensitive:** no", "**Difficulty:** E", "", "### CCF-D2-002", "**Type:** multiple-select",
    "**Stem:** Pick TWO.", "- A. a", "- B. b", "- C. c", "**Answer:** C, A", "**Domain/Lesson:** D2 / M2.1",
    "**Difficulty:** H", "", "### CCF-D3-003", "**Type:** single", "**Stem:** s", "- A. a", "- B. b",
    "**Answer:** E", "**Domain/Lesson:** D3", "**Difficulty:** M", "",
  ].join("\n");
  const { items, errors } = parseBank(md);
  assert.equal(items.length, 2);
  assert.equal(items[0].stem, "Which layer\nruns the OS?");
  assert.equal(items[0].answer, "B");
  assert.equal(items[1].answer, "AC");
  assert.equal(items[1].domain, "D2");
  assert.deepEqual(errors.map((e) => e.id), ["CCF-D3-003"]);
});
