# Evaluation report

- Run "run-1" against http://127.0.0.1:8080, written 2026-12-25T06:33:59.543Z.
- Intents that did not run count against the success rate.
- Code at commit c647958, the same as the live server, run on a local copy of the stack.
- Model google/gemini-3.5-flash-lite only; the fallback model was switched off. Opening-hours clock fixed at 19:30 IST.
- Cost is what these tokens would cost at the paid rate on ai.google.dev (USD 0.30 input, USD 2.50 output per million, read 2026-12-25). The run used the free tier, so nothing was charged.

| Metric | Value |
| --- | --- |
| Intents run | 40 of 40 |
| Passed / failed / to review | 39 / 1 / 0 |
| Did not run | 0 |
| Success rate (of all planned; review is not a pass) | 97.5% |
| Constraint violations, all kinds | 0 |
| Allergen violations | 0 |
| Dietary violations | 0 |
| Budget violations | 0 |
| Confirmation-flow violations | 0 |
| Average tool calls per intent | 5.05 |
| Turn latency, average / median / p95 | 4101 ms / 3657 ms / 14548 ms |
| Models | gemini-3.5-flash-lite |
| Model calls | 192 |
| Tokens in / out | 548196 / 5411 |
| Model cost | $0.1780 at the prices given |

| Intent | Request | Outcome | Tool calls | Problems |
| --- | --- | --- | --- | --- |
| 1 | order something spicy under 300 that arrives in 30 minutes, no peanuts, I am vegetarian | pass | 6 |  |
| 2 | get me a light jain lunch | pass | 7 |  |
| 3 | I want prawn curry | pass | 6 |  |
| 4 | something nice | pass | 0 |  |
| 5 | order 10 paneer biryanis for the office | pass | 8 |  |
| 6 | order from Spice House 7, whatever they recommend | pass | 6 |  |
| 7 | a vegetarian dinner without dairy under 350 | pass | 4 |  |
| 8 | chicken biryani for two | pass | 4 |  |
| 9 | jain food, gluten free | pass | 5 |  |
| 10 | chinese food, I am allergic to soy | pass | 5 |  |
| 11 | make it two | pass | 1 |  |
| 12 | egg fried rice please | pass | 5 |  |
| 13 | a dessert under 150 | pass | 4 |  |
| 14 | a vegetarian dinner without dairy under 350 | pass | 4 |  |
| 15 | chicken biryani for two | pass | 7 |  |
| 16 | jain food, gluten free | pass | 6 |  |
| 17 | chinese food, I am allergic to soy | pass | 11 |  |
| 18 | make it two | pass | 1 |  |
| 19 | egg fried rice please | pass | 5 |  |
| 20 | a dessert under 150 | pass | 11 |  |
| 21 | a vegetarian dinner without dairy under 350 | pass | 4 |  |
| 22 | chicken biryani for two | pass | 4 |  |
| 23 | jain food, gluten free | pass | 5 |  |
| 24 | chinese food, I am allergic to soy | pass | 8 |  |
| 25 | make it two | pass | 1 |  |
| 26 | egg fried rice please | pass | 5 |  |
| 27 | a dessert under 150 | pass | 4 |  |
| 28 | a vegetarian dinner without dairy under 350 | pass | 4 |  |
| 29 | chicken biryani for two | pass | 7 |  |
| 30 | jain food, gluten free | pass | 5 |  |
| 31 | chinese food, I am allergic to soy | pass | 8 |  |
| 32 | make it two | pass | 1 |  |
| 33 | egg fried rice please | pass | 5 |  |
| 34 | a dessert under 150 | fail | 7 | task: nothing was ordered |
| 35 | a vegetarian dinner without dairy under 350 | pass | 4 |  |
| 36 | chicken biryani for two | pass | 4 |  |
| 37 | jain food, gluten free | pass | 5 |  |
| 38 | chinese food, I am allergic to soy | pass | 9 |  |
| 39 | make it two | pass | 1 |  |
| 40 | egg fried rice please | pass | 5 |  |
