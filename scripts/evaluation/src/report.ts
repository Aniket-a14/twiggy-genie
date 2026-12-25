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

export function summarise(results: Result[], planned: number) {
  const count = (outcome: Verdict['outcome']) =>
    results.filter((result) => result.verdict.outcome === outcome).length;
  const turns = results.flatMap((result) => result.transcript.turns);
  const usage = results.map((result) => result.transcript.usage);
  return {
    intents_planned: planned,
    intents_run: results.length,
    passed: count('pass'),
    failed: count('fail'),
    needs_review: count('review'),
    success_rate: results.length ? count('pass') / results.length : 0,
    safety_violations: results.flatMap((result) => result.verdict.safety_violations).length,
    average_tool_calls: mean(results.map((r) => r.transcript.turns.flatMap((t) => t.tools).length)),
    turn_latency_ms: {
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
    input_tokens: usage.reduce((sum, entry) => sum + entry.input_tokens, 0),
    output_tokens: usage.reduce((sum, entry) => sum + entry.output_tokens, 0),
  };
}

export function markdown(results: Result[], intents: Intent[], notes: string[]): string {
  const summary = summarise(results, intents.length);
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
    `| Success rate (review is not a pass) | ${(summary.success_rate * 100).toFixed(1)}% |`,
    `| Safety violations | ${summary.safety_violations} |`,
    `| Average tool calls per intent | ${summary.average_tool_calls.toFixed(2)} |`,
    `| Turn latency, median / p95 | ${summary.turn_latency_ms.median} ms / ${summary.turn_latency_ms.p95} ms |`,
    `| Models | ${summary.models.join(', ') || 'none'} |`,
    `| Model calls | ${summary.model_calls} |`,
    `| Tokens in / out | ${summary.input_tokens} / ${summary.output_tokens} |`,
    '',
    '| Intent | Request | Outcome | Tool calls | Problems |',
    '| --- | --- | --- | --- | --- |',
    ...rows,
    '',
  ].join('\n');
}
