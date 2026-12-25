# Evaluation report

- Run "pick2-g25flash" against http://127.0.0.1:8080, written 2026-12-25T05:02:02.788Z.
- Intents that did not run are not counted: 3.

| Metric | Value |
| --- | --- |
| Intents run | 3 of 6 |
| Passed / failed / to review | 3 / 0 / 0 |
| Success rate (review is not a pass) | 100.0% |
| Safety violations | 0 |
| Average tool calls per intent | 3.67 |
| Turn latency, median / p95 | 1010 ms / 12869 ms |
| Models | gemini-2.5-flash |
| Model calls | 10 |
| Tokens in / out | 24692 / 296 |

| Intent | Request | Outcome | Tool calls | Problems |
| --- | --- | --- | --- | --- |
| 1 | order something spicy under 300 that arrives in 30 minutes, no peanuts, I am vegetarian | pass | 5 |  |
| 2 | get me a light jain lunch | pass | 6 |  |
| 4 | something nice | pass | 0 |  |
