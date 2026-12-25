# Known issues and limitations

- A client holding an evaluation token or a login token can preview and place an order without asking a person; the server cannot detect this. Only the connection token made on the profile page makes orders wait for approval on the website.
- Allergen tags come from the dataset and are identical for every dish of the same name; they are not kitchen-verified.
- No tag exists for fish, sesame or mustard, so users declaring them cannot order.
- Travel time uses straight-line distance at 20 km/h.
- The simulator runs much faster than the ETA shown.
- Genie accepts a narrow set of yes and no phrases; anything else is treated as a new request.
- Genie reads allergies mentioned in a conversation with fixed patterns, so unusual wording can be missed, and a new conversation or another MCP client does not know them. Saving an allergy in the profile is what always enforces it.
- If the cart service is unreachable for more than 30 seconds after an order, dishes added meanwhile join the ordered ones in the cart. The next preview shows all of them before anything is placed.
- Genie handles one message per conversation at a time, tracked in memory, so it assumes a single agent instance.
- Rate limits are counted per network address. Requests through the web app reach the server from Vercel's addresses, so web users share them (for example 20 sign-ins or sign-ups and 60 chat messages a minute per address).
- Each server release restarts everything, including the database, and takes the service down for about a minute.
- Voice uses the browser's speech service. Chrome sends the audio to Google, and browsers without the service show no microphone button.
- Genie understands Hinglish but often answers it in English.
- "The usual" is the most repeated of the last 20 orders that were not cancelled. Those dishes and restaurants are sent to the model provider with each message.
- In a group order, a friend's diet and allergies are read when they add a dish. A change they make afterwards is not seen for dishes already added.
- The host can remove a friend's dish in the web app, not through the MCP tools.
- Weather comes from [Open-Meteo](https://open-meteo.com/) (CC BY 4.0), which is sent the delivery position rounded to one decimal of a degree, about ten kilometres.
- Genie holds back a sentence that names a price or restaurant it was not told about. It cannot judge other claims, and it can hold back a true sentence that words an amount differently.
