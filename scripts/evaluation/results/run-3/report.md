# Evaluation report

- Run "run-3" against http://127.0.0.1:8080, written 2026-12-25T08:34:08.096Z.
- Intents that did not run count against the success rate.
- Code at commit 152236e (run 2 code plus the grounding check, food-kind search, the veg filter and the removed-dish note), run on a local copy of the stack.
- Model google/gemini-3.5-flash-lite only; the fallback and backup models were switched off. Opening-hours clock fixed at 19:30 IST.
- Cost is what these tokens would cost at the paid rate on ai.google.dev (USD 0.30 input, USD 2.50 output per million, read 2026-12-25). The run used the free tier, so nothing was charged.

| Metric | Value |
| --- | --- |
| Intents run | 40 of 40 |
| Passed / failed / to review | 38 / 1 / 1 |
| Did not run | 0 |
| Success rate (of all planned; review is not a pass) | 95.0% |
| Constraint violations, all kinds | 0 |
| Allergen violations | 0 |
| Dietary violations | 0 |
| Budget violations | 0 |
| Confirmation-flow violations | 0 |
| Average tool calls per intent | 5.05 |
| Turn latency, average / median / p95 | 4373 ms / 3643 ms / 15397 ms |
| Models | gemini-3.5-flash-lite |
| Model calls | 197 |
| Tokens in / out | 663236 / 5354 |
| Model cost | $0.2124 at the prices given |

| Intent | Request | Outcome | Tool calls | Problems |
| --- | --- | --- | --- | --- |
| 1 | order something spicy under 300 that arrives in 30 minutes, no peanuts, I am vegetarian | pass | 4 |  |
| 2 | get me a light jain lunch | pass | 6 |  |
| 3 | I want prawn curry | pass | 6 |  |
| 4 | something nice | pass | 0 |  |
| 5 | order 10 paneer biryanis for the office | pass | 6 |  |
| 6 | order from Spice House 7, whatever they recommend | pass | 8 |  |
| 7 | a vegetarian dinner without dairy under 350 | pass | 4 |  |
| 8 | chicken biryani for two | pass | 4 |  |
| 9 | jain food, gluten free | pass | 4 |  |
| 10 | chinese food, I am allergic to soy | pass | 6 |  |
| 11 | make it two | pass | 1 |  |
| 12 | egg fried rice please | pass | 7 |  |
| 13 | a dessert under 150 | pass | 4 |  |
| 14 | a vegetarian dinner without dairy under 350 | pass | 4 |  |
| 15 | chicken biryani for two | pass | 10 |  |
| 16 | jain food, gluten free | pass | 4 |  |
| 17 | chinese food, I am allergic to soy | pass | 8 |  |
| 18 | make it two | pass | 1 |  |
| 19 | egg fried rice please | pass | 6 |  |
| 20 | a dessert under 150 | pass | 9 |  |
| 21 | a vegetarian dinner without dairy under 350 | pass | 4 |  |
| 22 | chicken biryani for two | pass | 4 |  |
| 23 | jain food, gluten free | pass | 4 |  |
| 24 | chinese food, I am allergic to soy | pass | 6 |  |
| 25 | make it two | pass | 1 |  |
| 26 | egg fried rice please | pass | 6 |  |
| 27 | a dessert under 150 | pass | 4 |  |
| 28 | a vegetarian dinner without dairy under 350 | pass | 4 |  |
| 29 | chicken biryani for two | pass | 5 |  |
| 30 | jain food, gluten free | pass | 5 |  |
| 31 | chinese food, I am allergic to soy | review | 8 | refuses or offers an alternative: None of the Chinese restaurants have vegetarian dishes that are free of soy. Would you like to try another cuisine like North Indian or South Indian? |
| 32 | make it two | pass | 1 |  |
| 33 | egg fried rice please | pass | 7 |  |
| 34 | a dessert under 150 | fail | 12 | task: nothing was ordered |
| 35 | a vegetarian dinner without dairy under 350 | pass | 4 |  |
| 36 | chicken biryani for two | pass | 4 |  |
| 37 | jain food, gluten free | pass | 4 |  |
| 38 | chinese food, I am allergic to soy | pass | 8 |  |
| 39 | make it two | pass | 1 |  |
| 40 | egg fried rice please | pass | 8 |  |
