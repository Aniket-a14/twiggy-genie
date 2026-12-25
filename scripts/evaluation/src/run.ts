/**
 * pnpm eval -- --run <name> [--url http://127.0.0.1:8080] [--only 1,4] [--pause-ms 0]
 *   [--usd-per-million-input N --usd-per-million-output N]
 * Finished intents are kept, so a run stopped by a quota can be continued with the same name.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { createClient } from './client.ts';
import { play } from './conversation.ts';
import { loadDataset, loadIntents } from './dataset.ts';
import { judge } from './judge.ts';
import { markdown, type Result, summarise } from './report.ts';

const GIVE_UP_AFTER = 3;

const { values } = parseArgs({
  args: process.argv.slice(2).filter((argument) => argument !== '--'),
  options: {
    run: { type: 'string' },
    url: { type: 'string', default: 'http://127.0.0.1:8080' },
    only: { type: 'string' },
    'pause-ms': { type: 'string', default: '0' },
    note: { type: 'string', multiple: true, default: [] },
    'usd-per-million-input': { type: 'string' },
    'usd-per-million-output': { type: 'string' },
  },
});
const say = (line: string) => process.stdout.write(`${line}\n`);

if (!values.run || !/^[\w.-]+$/.test(values.run)) {
  say('Give the run a name: pnpm eval -- --run first');
  process.exit(1);
}

const folder = new URL(`../results/${values.run}/`, import.meta.url);
mkdirSync(folder, { recursive: true });
const data = loadDataset();
const only = values.only?.split(',').map(Number);
const intents = loadIntents().filter((intent) => !only || only.includes(intent.id));
const client = createClient(values.url);
const pause = () => new Promise<void>((resolve) => setTimeout(resolve, Number(values['pause-ms'])));

const results: Result[] = [];
let failures = 0;
for (const intent of intents) {
  const file = new URL(`${String(intent.id).padStart(2, '0')}.json`, folder);
  try {
    let transcript: Result['transcript'];
    try {
      transcript = (JSON.parse(readFileSync(file, 'utf8')) as Result).transcript;
    } catch {
      transcript = await play(client, intent, pause);
    }
    // Verdicts are recomputed from stored transcripts, so judging rules can be fixed without new calls.
    const result = { transcript, verdict: judge(intent, transcript, data) };
    writeFileSync(file, `${JSON.stringify(result, null, 2)}\n`);
    results.push(result);
    failures = 0;
    say(`${intent.id}: ${result.verdict.outcome}`);
  } catch (error) {
    // Not recorded: an outage is not a verdict on the agent. Running again retries it.
    say(`${intent.id}: did not run (${String(error)})`);
    if (++failures >= GIVE_UP_AFTER) break;
  }
}

const input = values['usd-per-million-input'];
const output = values['usd-per-million-output'];
const prices = input && output ? { input: Number(input), output: Number(output) } : undefined;

const notes = [
  `Run "${values.run}" against ${values.url}, written ${new Date().toISOString()}.`,
  'Intents that did not run count against the success rate.',
  ...values.note,
];
writeFileSync(new URL('report.md', folder), markdown(results, intents, notes, prices));
writeFileSync(
  new URL('summary.json', folder),
  `${JSON.stringify(summarise(results, intents.length, prices), null, 2)}\n`,
);
say(JSON.stringify(summarise(results, intents.length, prices), null, 2));
