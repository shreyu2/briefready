import assert from 'node:assert/strict';
import { SAMPLE_PRESETS } from '../src/data/presets.js';
import { runDeterministicAnalysis } from '../src/services/ruleEngine.js';
import { verifyAnalysis } from '../src/utils/verifier.js';

// 1. Verify all 3 presets produce grounded Confirmed, Unclear, and Missing buckets
for (const preset of SAMPLE_PRESETS) {
  const raw = runDeterministicAnalysis(preset.text);
  const verified = verifyAnalysis(raw, preset.text);

  assert.ok(verified.auditItems.length > 0, `${preset.id}: expected audit items`);
  assert.ok(
    verified.auditItems.some((i) => i.status === 'Missing'),
    `${preset.id}: expected Missing items to surface omitted decisions`
  );

  for (const item of verified.auditItems) {
    if (item.status === 'Confirmed' || item.status === 'Unclear') {
      assert.ok(item.exactQuote, `${preset.id}: ${item.label} missing exactQuote`);
      assert.ok(
        preset.text.toLowerCase().includes(item.exactQuote.toLowerCase()),
        `${preset.id}: quote "${item.exactQuote}" not found verbatim in source`
      );
    }
  }
}

// 2. Verify minimal/ambiguous single-word input falls back cleanly to "To be confirmed"
const minimalRaw = runDeterministicAnalysis('hello');
const minimalVerified = verifyAnalysis(minimalRaw, 'hello');
assert.equal(minimalVerified.briefFields.confirmedFeatures, 'To be confirmed');
assert.equal(minimalVerified.briefFields.timeline, 'To be confirmed');
assert.equal(minimalVerified.briefFields.budget, 'To be confirmed');

// 3. Verify Anti-Hallucination Substring Guardrail downgrades fabricated quotes
const sampleText = 'Need a landing page by May 10th.';
const fabricatedPayload = {
  auditItems: [
    {
      category: 'budget',
      label: 'Fabricated Budget',
      status: 'Confirmed',
      value: '$10,000 fixed',
      exactQuote: 'budget is $10,000',
      rationale: 'Hallucinated quote test',
    },
  ],
  briefFields: {
    projectGoal: 'To be confirmed',
    targetPages: 'To be confirmed',
    confirmedFeatures: 'To be confirmed',
    timeline: 'To be confirmed',
    contentProvider: 'To be confirmed',
    budget: '$10,000 fixed',
    definitionOfDone: 'To be confirmed',
  },
  checklist: [],
  questions: [],
};

const guarded = verifyAnalysis(fabricatedPayload, sampleText);
assert.equal(guarded.auditItems[0].status, 'Missing');
assert.equal(guarded.briefFields.budget, 'To be confirmed');

console.log('ALL BRIEFREADY EXTRACTION & GUARDRAIL ASSERTIONS PASSED!');
