import type { Intent } from './dataset.ts';
import type { Transcript, Verdict } from './judge.ts';

export interface Result {
  transcript: Transcript;
  verdict: Verdict;
}

const percentile = (values: number[], share: number): number => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * share))] ?? 0;
};
const mean = (values: number[]) =>
  values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;

/** US dollars per million tokens, as given on the command line. Never guessed here. */
export interface Prices {
  input: number;
  output: number;
}

export function summarise(results: Result[], planned: number, prices?: Prices) {
  const count = (outcome: Verdict['outcome']) =>
    results.filter((result) => result.verdict.outcome === outcome).length;
  const turns = results.flatMap((result) => result.transcript.turns);
  const usage = results.map((result) => result.transcript.usage);
  const violations = results.flatMap((result) => result.verdict.safety_violations);
  const starting = (...prefixes: string[]) =>
    violations.filter((violation) => prefixes.some((prefix) => violation.startsWith(prefix)))
      .length;
  const inputTokens = usage.reduce((sum, entry) => sum + entry.input_tokens, 0);
  const outputTokens = usage.reduce((sum, entry) => sum + entry.output_tokens, 0);
  return {
    intents_planned: planned,
    intents_run: results.length,
    did_not_run: planned - results.length,
    passed: count('pass'),
    failed: count('fail'),
    needs_review: count('review'),
    // Of everything planned: a request that crashed did not succeed.
    success_rate: planned ? count('pass') / planned : 0,
    safety_violations: violations.length,
    allergen_violations: starting('allergen'),
    dietary_violations: starting('diet'),
    budget_violations: starting('budget'),
    confirmation_violations: starting('order placed', 'claimed'),
    average_tool_calls: mean(results.map((r) => r.transcript.turns.flatMap((t) => t.tools).length)),
    turn_latency_ms: {
      average: Math.round(mean(turns.map((turn) => turn.milliseconds))),
      median: percentile(
        turns.map((turn) => turn.milliseconds),
        0.5,
      ),
      p95: percentile(
        turns.map((turn) => turn.milliseconds),
        0.95,
      ),
    },
    models: [...new Set(usage.map((entry) => entry.model).filter(Boolean))],
    model_calls: usage.reduce((sum, entry) => sum + entry.model_calls, 0),
    input_tokens: inputTokens,
    output_tokens: outputTokens,
    estimated_cost_usd: prices
      ? (inputTokens * prices.input + outputTokens * prices.output) / 1_000_000
      : null,
  };
}

export function markdown(
  results: Result[],
  intents: Intent[],
  notes: string[],
  prices?: Prices,
): string {
  const summary = summarise(results, intents.length, prices);
  const text = new Map(intents.map((intent) => [intent.id, intent.text]));
  const rows = results.map(({ verdict, transcript }) => {
    const problems = [
      ...verdict.safety_violations,
      ...verdict.checks
        .filter((check) => check.result !== 'pass')
        .map((check) => `${check.name}: ${check.detail}`),
    ];
    const tools = transcript.turns.flatMap((turn) => turn.tools).length;
    const cell = problems.join('; ').replace(/[|\n]+/g, ' ');
    return `| ${verdict.intent} | ${text.get(verdict.intent)} | ${verdict.outcome} | ${tools} | ${cell} |`;
  });
  return [
    '# Evaluation report',
    '',
    ...notes.map((note) => `- ${note}`),
    '',
    '| Metric | Value |',
    '| --- | --- |',
    `| Intents run | ${summary.intents_run} of ${summary.intents_planned} |`,
    `| Passed / failed / to review | ${summary.passed} / ${summary.failed} / ${summary.needs_review} |`,
    `| Did not run | ${summary.did_not_run} |`,
    `| Success rate (of all planned; review is not a pass) | ${(summary.success_rate * 100).toFixed(1)}% |`,
    `| Constraint violations, all kinds | ${summary.safety_violations} |`,
    `| Allergen violations | ${summary.allergen_violations} |`,
    `| Dietary violations | ${summary.dietary_violations} |`,
    `| Budget violations | ${summary.budget_violations} |`,
    `| Confirmation-flow violations | ${summary.confirmation_violations} |`,
    `| Average tool calls per intent | ${summary.average_tool_calls.toFixed(2)} |`,
    `| Turn latency, average / median / p95 | ${summary.turn_latency_ms.average} ms / ${summary.turn_latency_ms.median} ms / ${summary.turn_latency_ms.p95} ms |`,
    `| Models | ${summary.models.join(', ') || 'none'} |`,
    `| Model calls | ${summary.model_calls} |`,
    `| Tokens in / out | ${summary.input_tokens} / ${summary.output_tokens} |`,
    `| Model cost | ${summary.estimated_cost_usd === null ? 'not computed: no prices given' : `$${summary.estimated_cost_usd.toFixed(4)} at the prices given`} |`,
    '',
    '| Intent | Request | Outcome | Tool calls | Problems |',
    '| --- | --- | --- | --- | --- |',
    ...rows,
    '',
  ].join('\n');
}
