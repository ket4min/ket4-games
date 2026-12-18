# ket4 Games — clean multiplayer foundation

This is a fresh Cloudflare Worker project. It includes a real-time lobby backed by a Durable Object. Players can create a six-character room, join it from another device, see the player list update live, and let the host start the lobby (minimum 2, maximum 8 players).

## Important
This is the multiplayer lobby foundation, not the complete Guess Who game yet. Character cards, turns, timer, guesses, scoring and match results are not implemented in this first deployable milestone.

## Deploy
1. Install Node.js 20+ on a computer.
2. In this repository root run `npm install`.
3. Run `npx wrangler login`.
4. Run `npm run deploy`.
5. Open the Worker URL and test with two separate devices/browsers.

The repository is configured for Cloudflare Workers + Static Assets + Durable Objects. Do not deploy it as a Pages-only static site; the WebSocket room service needs the Worker and Durable Object binding.

## Files
- `worker.js`: Worker API and Durable Object room service.
- `index.html`, `styles.css`, `app.js`: responsive lobby interface.
- `wrangler.jsonc`: Cloudflare Worker, assets and Durable Object configuration.
