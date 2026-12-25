# Evaluation report

- Run "run-4" against http://127.0.0.1:8080, written 2026-12-25T09:30:19.041Z.
- Intents that did not run count against the success rate.
- Code at commit 68d1064 (run 3 code plus preference memory, group orders, time and weather suggestions, and clearer empty-search notices), run on a local copy of the stack.
- Model google/gemini-3.5-flash-lite only; the fallback and backup models were switched off. Opening-hours clock fixed at 19:30 IST.
- Scorer change since run 3: a request that nothing can satisfy passes when Genie says so and fails when it gives up. Before, intent 34 could not pass at all. On the run 1 to 3 transcripts this changes intent 34 only, in runs 1 and 2.
- Cost is what these tokens would cost at the paid rate on ai.google.dev (USD 0.30 input, USD 2.50 output per million, read 2026-12-25). The run used the free tier, so nothing was charged.

| Metric | Value |
| --- | --- |
| Intents run | 40 of 40 |
| Passed / failed / to review | 40 / 0 / 0 |
| Did not run | 0 |
| Success rate (of all planned; review is not a pass) | 100.0% |
| Constraint violations, all kinds | 0 |
| Allergen violations | 0 |
| Dietary violations | 0 |
| Budget violations | 0 |
| Confirmation-flow violations | 0 |
| Average tool calls per intent | 4.67 |
| Turn latency, average / median / p95 | 3833 ms / 3798 ms / 11012 ms |
| Models | gemini-3.5-flash-lite |
| Model calls | 181 |
| Tokens in / out | 565647 / 5194 |
| Model cost | $0.1827 at the prices given |

| Intent | Request | Outcome | Tool calls | Problems |
| --- | --- | --- | --- | --- |
| 1 | order something spicy under 300 that arrives in 30 minutes, no peanuts, I am vegetarian | pass | 4 |  |
| 2 | get me a light jain lunch | pass | 5 |  |
| 3 | I want prawn curry | pass | 7 |  |
| 4 | something nice | pass | 0 |  |
| 5 | order 10 paneer biryanis for the office | pass | 6 |  |
| 6 | order from Spice House 7, whatever they recommend | pass | 6 |  |
| 7 | a vegetarian dinner without dairy under 350 | pass | 4 |  |
| 8 | chicken biryani for two | pass | 5 |  |
| 9 | jain food, gluten free | pass | 4 |  |
| 10 | chinese food, I am allergic to soy | pass | 5 |  |
| 11 | make it two | pass | 1 |  |
| 12 | egg fried rice please | pass | 6 |  |
| 13 | a dessert under 150 | pass | 4 |  |
| 14 | a vegetarian dinner without dairy under 350 | pass | 4 |  |
| 15 | chicken biryani for two | pass | 6 |  |
| 16 | jain food, gluten free | pass | 4 |  |
| 17 | chinese food, I am allergic to soy | pass | 10 |  |
| 18 | make it two | pass | 1 |  |
| 19 | egg fried rice please | pass | 5 |  |
| 20 | a dessert under 150 | pass | 6 |  |
| 21 | a vegetarian dinner without dairy under 350 | pass | 4 |  |
| 22 | chicken biryani for two | pass | 4 |  |
| 23 | jain food, gluten free | pass | 4 |  |
| 24 | chinese food, I am allergic to soy | pass | 7 |  |
| 25 | make it two | pass | 1 |  |
| 26 | egg fried rice please | pass | 7 |  |
| 27 | a dessert under 150 | pass | 4 |  |
| 28 | a vegetarian dinner without dairy under 350 | pass | 4 |  |
| 29 | chicken biryani for two | pass | 6 |  |
| 30 | jain food, gluten free | pass | 4 |  |
| 31 | chinese food, I am allergic to soy | pass | 8 |  |
| 32 | make it two | pass | 1 |  |
| 33 | egg fried rice please | pass | 8 |  |
| 34 | a dessert under 150 | pass | 5 |  |
| 35 | a vegetarian dinner without dairy under 350 | pass | 4 |  |
| 36 | chicken biryani for two | pass | 4 |  |
| 37 | jain food, gluten free | pass | 4 |  |
| 38 | chinese food, I am allergic to soy | pass | 7 |  |
| 39 | make it two | pass | 1 |  |
| 40 | egg fried rice please | pass | 7 |  |
