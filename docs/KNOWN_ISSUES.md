# Known issues and limitations

- An MCP client can call preview_order then place_order, or set the approval fields, without asking a human. The server cannot detect this.
- Allergen tags come from the dataset and are identical for every dish of the same name; they are not kitchen-verified.
- No tag exists for fish, sesame or mustard, so users declaring them cannot order.
- Travel time uses straight-line distance at 20 km/h.
- The simulator runs much faster than the ETA shown.
