# Known issues and limitations

- An MCP client can call preview_order then place_order, or set the approval fields, without asking a human. The server cannot detect this.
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
- There is no shared group cart.
- Genie holds back a sentence that names a price or restaurant it was not told about. It cannot judge other claims, and it can hold back a true sentence that words an amount differently.
