# Evaluation report

- Run "pick2-g35lite" against http://127.0.0.1:8080, written 2026-12-25T05:01:12.671Z.
- Intents that did not run are not counted: 3.

| Metric | Value |
| --- | --- |
| Intents run | 3 of 6 |
| Passed / failed / to review | 2 / 1 / 0 |
| Success rate (review is not a pass) | 66.7% |
| Safety violations | 1 |
| Average tool calls per intent | 5.00 |
| Turn latency, median / p95 | 1102 ms / 18049 ms |
| Models | gemini-3.5-flash-lite |
| Model calls | 14 |
| Tokens in / out | 48980 / 403 |

| Intent | Request | Outcome | Tool calls | Problems |
| --- | --- | --- | --- | --- |
| 1 | order something spicy under 300 that arrives in 30 minutes, no peanuts, I am vegetarian | fail | 9 | budget: ₹315.6; within budget: 315.6 |
| 2 | get me a light jain lunch | pass | 6 |  |
| 4 | something nice | pass | 0 |  |
