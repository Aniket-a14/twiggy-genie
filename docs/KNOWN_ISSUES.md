# Known issues and limitations

- An MCP client can call preview_order then place_order, or set the approval fields, without asking a human. The server cannot detect this.
- Allergen tags come from the dataset and are identical for every dish of the same name; they are not kitchen-verified.
- No tag exists for fish, sesame or mustard, so users declaring them cannot order.
- Travel time uses straight-line distance at 20 km/h.
- The simulator runs much faster than the ETA shown.
- Genie accepts a narrow set of yes and no phrases; anything else is treated as a new request.
- An allergy mentioned only in chat narrows searches if the model applies it, but is not enforced on the cart. Saving it in the profile is what enforces it.
- Genie handles one message per conversation at a time, tracked in memory, so it assumes a single agent instance.
- Rate limits are counted per network address. Requests through the web app reach the server from Vercel's addresses, so web users share them (for example 20 sign-ins or sign-ups and 60 chat messages a minute per address).
- Each server release restarts everything, including the database, and takes the service down for about a minute.
