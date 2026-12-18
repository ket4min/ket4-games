# ket4 Games
Cloudflare Worker + Durable Objects multiplayer footballer guessing game.

## Deploy
Use the existing Cloudflare Worker GitHub integration. Keep `worker.js`, `wrangler.jsonc`, and `package.json` in repository root; put `index.html`, `app.js`, and `styles.css` in `public/`. Deploy command: `npx wrangler deploy`.

## Game
2–8 players. Host supplies a unique footballer pool (at least 24 names), chooses 2/3/5 rounds. A random pool of 24 is selected; each player receives a different secret footballer. Players see other players' assigned names, ask a question to all opponents, answer yes/no/unknown when asked, and make one guess on their turn. Correct guess score is 2N minus 2 points for each earlier correct stage that round; wrong guess is -5. The card grid is a local elimination aid.
