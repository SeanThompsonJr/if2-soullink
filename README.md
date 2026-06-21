# IF2 Soul-Link Tracker

A shared soul-link nuzlocke tracker for **Pokémon Infinite Fusion 2: Hoenn**. An
in-game mod reads your party (exact fusion head/body IDs, nicknames, levels,
fainted status) and pushes it to a website where you and a friend see both
parties side by side, pair members with shared names, reassign those pairs, and
mark dead pairs into a graveyard.

## How it works

```
IF2 game + Ruby mod  --POST /api/sync-->  Next.js site (+ Prisma DB)  <--browser-- you & friend
```

- **Mod** (`mod/999_SoulLinkSync.rb`) — press a key in-game to push your party.
- **Site** — Next.js App Router + Prisma. SQLite locally, Postgres on Render.
- Fusions are identified by `head.body` IDs; sprites resolve from community
  sprite repos by `head.body.png` with an autogen fallback.

## Local setup

```bash
npm install
cp .env.example .env            # adjust SESSION_SECRET if you like
npx prisma migrate dev --name init
npm run db:seed                 # creates two players + push tokens
npm run dev                     # http://localhost:3000
```

Seeded logins (change these in `prisma/seed.ts`): `sean / changeme1` and
`friend / changeme2`. Each player's **push token** (printed by the seed) goes
into their copy of the mod.

### Try it without the game

```bash
curl -X POST http://localhost:3000/api/sync -H "content-type: application/json" \
  -d '{"token":"sean-token-CHANGE-ME","party":[
        {"slot":0,"isFused":true,"headId":25,"bodyId":6,"nickname":"Pikazard","level":34},
        {"slot":1,"isFused":false,"headId":197,"nickname":"Umbreon","level":31,"status":"fainted"}]}'
```

Then open the site, log in, and you'll see the party. Re-POST with changes to
confirm existing soul-links stay attached.

## The in-game mod

1. Copy `mod/999_SoulLinkSync.rb` into the game's `Data/Scripts` folder.
2. Edit the `CONFIG` block: set `SITE_URL` to your Render URL and `PUSH_TOKEN`
   to your token.
3. In-game, press **F8** on the map to sync.

The mod always writes `Saves/soullink_party.json` and also tries a direct HTTPS
POST. If your build blocks in-game networking, run the fallback uploader:

```powershell
powershell -ExecutionPolicy Bypass -File mod/uploader.ps1 `
  -SaveFile "C:\path\to\game\Saves\soullink_party.json" `
  -SiteUrl  "https://your-app.onrender.com/api/sync"
```

**Verify on your install** (commented in the script): party accessor
(`$player` vs `$Trainer`), the fusion→head/body math (`NB_POKEMON`), and the
national-dex lookup. The script tries the common paths and logs what it finds.

## Deploy to Render

1. Push this folder to a GitHub repo.
2. In `prisma/schema.prisma` change `provider = "sqlite"` to `"postgresql"`,
   then (against a Postgres URL) run `npx prisma migrate dev --name init` and
   commit `prisma/migrations`.
3. Create a Render **Blueprint** from `render.yaml` (web service + free
   Postgres). It runs `prisma migrate deploy` on build.
4. After first deploy, seed the two players once (Render shell):
   `npm run db:seed` — or add accounts via Prisma Studio.
5. Set each player's push token in their mod, point `SITE_URL` at the Render URL.

## Data model (Prisma)

- **User** — login + `pushToken` for the mod.
- **Mon** — slot, `headId`/`bodyId`/`variant`, nickname, level, status
  (`alive`/`fainted`/`boxed`).
- **SoulLink** — pairs one mon from each player, `sharedName`, status
  (`alive`/`dead`). Reassign = repoint a side; mark dead = graveyard.

Re-syncing matches incoming mons to existing rows (by head+body+nickname, then
slot) so links survive reorders and swap-outs; missing mons become `boxed`
rather than deleted.
