# IF2 Soul-Link Tracker — Full Setup & Usage Guide

Everything you need to (1) run the site locally, (2) put it on Render so you and
your friend can both reach it, and (3) install + use the in-game mod.

Read top to bottom the first time. After that, the **Quick reference** at the
bottom is all you'll usually need.

---

## 0. What this is

- A website that shows **both players' parties side by side**.
- An **in-game mod** that, on a keypress, sends your current party (exact fusion
  head/body IDs, nicknames, levels, fainted status) to the site.
- A **soul-link system**: pair one of your Pokémon with one of your friend's,
  give the pair a shared name, reassign a pairing to a different Pokémon, and
  mark a pair dead (it moves to a graveyard).

Pieces:

| Folder / file | What it is |
|---|---|
| `app/`, `lib/`, `components/` | The Next.js website (pages + API). |
| `prisma/` | Database schema + seed script (creates the two players). |
| `mod/999_SoulLinkSync.rb` | The in-game mod (copy into the game). |
| `mod/uploader.ps1` | Fallback uploader if in-game internet doesn't work. |
| `render.yaml` | One-click Render deploy config. |

---

## 1. Run the site locally

You need **Node.js 18+** installed. Then, in this folder:

```bash
npm install
```

Create your local settings file (copy the example):

```bash
# Windows PowerShell
Copy-Item .env.example .env
```

Open `.env` and set a `SESSION_SECRET` to any long random string. Leave
`DATABASE_URL` as the SQLite default for local use.

Create the database and the two player accounts:

```bash
npx prisma migrate dev --name init
npm run db:seed
```

The seed prints two **push tokens** (one per player) — you'll need these for the
mod later. Default logins (change them in `prisma/seed.ts` if you want):

- `sean` / `changeme1`
- `friend` / `changeme2`

Start the site:

```bash
npm run dev
```

Open **http://localhost:3000**. Log in with one of the accounts above.

> **Tip:** to see real data before the mod is set up, you can fake a party push:
> ```bash
> curl -X POST http://localhost:3000/api/sync -H "content-type: application/json" \
>   -d '{"token":"sean-token-CHANGE-ME","party":[
>         {"slot":0,"isFused":true,"headId":25,"bodyId":6,"nickname":"Pikazard","level":34}]}'
> ```
> (Use the real token printed by the seed.)

### Useful local commands

| Command | What it does |
|---|---|
| `npm run dev` | Start the site at localhost:3000. |
| `npm run db:studio` | Open Prisma Studio to view/edit the database in a browser. |
| `npm run db:seed` | Re-create / update the two player accounts. |

---

## 2. Use the website

1. **Log in** (top right).
2. Your synced party shows on your side; your friend's on the other.
3. **Create a soul-link:** click **+ New soul-link**, then click one Pokémon on
   each side (a ✓ badge and purple ring show what's selected), type a shared
   name, and click **Create link**.
4. **Reassign a link:** in the *Soul-links* panel, click **Reassign <name>**,
   then click the new Pokémon on that player's side.
5. **Rename a link:** click **Rename**, edit inline, press **Save** (or Enter).
6. **Mark a pair dead:** click **Mark dead** — it moves to the **Graveyard** and
   greys out on both sides. **Revive** brings it back.
7. **Remove a link:** click **Unlink**, then **Confirm unlink?**.

Fainted Pokémon (from the game) show greyed-out automatically on the next sync.
Pokémon you swap out of your party are kept as **Boxed** (so their links aren't
lost) and appear in a collapsible section.

---

## 3. Deploy to Render (so you both can reach it)

You only do this once. After that, every `git push` redeploys automatically.

The database (`schema.prisma` provider) is already set to **postgresql**, and
`render.yaml` is set up so the deploy **creates the database tables and the two
accounts for you** — no migrations, no Render shell needed.

### 3a. Set your real logins and tokens (do this first)

Open `prisma/seed.ts` and change the two players' `username`, `password`, and
`pushToken` values. Pick long, random push tokens (these are the secrets the mod
uses). Then commit the change:

```bash
git add prisma/seed.ts
git commit -m "set real accounts"
```

### 3b. Put the project on GitHub

Git is already initialized and committed for you. You just need a GitHub repo to
push to:

1. Go to https://github.com/new, name it `if2-soullink`, leave it **empty**
   (no README/.gitignore), and click **Create repository**.
2. Back in this folder, run (replace `<you>` with your GitHub username):

```bash
git remote add origin https://github.com/<you>/if2-soullink.git
git push -u origin main
```

The first push pops a GitHub sign-in window — log in and it uploads.

### 3c. Create the Render services (Blueprint)

1. Go to https://render.com and sign in (you can sign in with GitHub).
2. Click **New → Blueprint**.
3. Choose your `if2-soullink` repo. Render reads `render.yaml` and shows a **web
   service** + a **free Postgres database**.
4. Click **Apply**. Render then, automatically:
   - creates the Postgres database,
   - sets `DATABASE_URL`, `SESSION_SECRET`, `SPRITE_BASE_URLS`,
   - builds the site, creates the tables, and seeds the two accounts.

Watch the build log; when it says **Live**, you're done. (First build ~3–5 min.)

### 3d. Note your URLs

- Site: `https://<your-service>.onrender.com`
- Sync endpoint (for the mod): `https://<your-service>.onrender.com/api/sync`

Log in with the username/password you set in `seed.ts`. The push tokens are the
ones you put in `seed.ts` too (used by the mod).

> **Heads-up:** Render's free web service sleeps after ~15 min of inactivity; the
> first visit after a nap takes ~30–60 seconds to wake. That's normal.

### Updating later

Any change: `git add -A && git commit -m "..." && git push` — Render redeploys
on its own.

> **Local dev note:** since the provider is now `postgresql`, `npm run dev`
> locally needs a Postgres URL. Simplest option: copy the Render database's
> **External Database URL** into your local `.env` as `DATABASE_URL`, so local
> and live share one database. Or just use the live site.

---

## 4. Install & use the in-game mod

> The mod is written but **needs a one-time check against your game's scripts**
> (see step 4c) because small details differ between game versions.

### 4a. Install

1. Find your game folder (where `Game.exe` lives). Inside it: `Data/Scripts`.
2. Copy **`mod/999_SoulLinkSync.rb`** into that `Data/Scripts` folder.
3. Open the copied file and edit the **CONFIG** block at the top:
   - `SITE_URL` → your sync endpoint
     (`http://localhost:3000/api/sync` for local testing, or your Render
     `.../api/sync` URL).
   - `PUSH_TOKEN` → **your** token from the seed output (each player uses their
     own).

### 4b. Use it

- In-game, while walking around the map, press **F8**.
- You'll see "Party synced to the tracker!" — refresh the website to see it.

If you instead see "Saved locally — run uploader.ps1", your game build blocks
in-game internet. Use the fallback uploader (keep it running while you play):

```powershell
powershell -ExecutionPolicy Bypass -File mod\uploader.ps1 `
  -SaveFile "C:\path\to\game\Saves\soullink_party.json" `
  -SiteUrl  "https://<your-service>.onrender.com/api/sync"
```

### 4c. One-time validation (do this once, with the game open)

The script tries the common code paths and **writes messages to the game's
console/log** describing what it found. If a sync shows wrong fusion numbers or
nothing happens, open `mod/999_SoulLinkSync.rb` and confirm these three things
against your `Data/Scripts` (each is commented `CONFIRM` in the file):

1. **Party access** — `$player.party` vs `$Trainer.party`.
2. **Fusion math** — the `NB_POKEMON` constant used to split a fused Pokémon
   back into head + body (search the scripts for `NB_POKEMON`).
3. **Dex number** — how a species maps to its National Dex number
   (`id_number`).

Once a single fused Pokémon syncs with the correct `head.body` number (compare
to what infinitefusiondex.com shows), you're done — it'll work for everything.

### 4d. Changing the sync key

In the CONFIG block, `TRIGGER_KEY = Input::F8`. If F8 doesn't register in your
build, change it to another key the engine supports (the file has a note), or
call `SoulLinkSync.sync` from a game event/debug console.

---

## 5. Quick reference

**Local dev**
```bash
npm install
Copy-Item .env.example .env       # first time only
npx prisma migrate dev --name init   # first time only
npm run db:seed                   # first time only (prints push tokens)
npm run dev                       # → http://localhost:3000
```

**Mod**
- File: `mod/999_SoulLinkSync.rb` → game's `Data/Scripts`
- Set `SITE_URL` + `PUSH_TOKEN` in its CONFIG block
- Sync key in-game: **F8**
- Fallback: run `mod/uploader.ps1`

**Render** (database + accounts are created automatically by the deploy)
- Edit `prisma/seed.ts` (real logins + push tokens), commit
- Create empty GitHub repo → `git remote add origin <url>` → `git push -u origin main`
- render.com → New → Blueprint → pick the repo → Apply → wait for **Live**
- Update later: `git add -A && git commit -m "..." && git push`

**Default logins:** `sean / changeme1`, `friend / changeme2`
(change in `prisma/seed.ts`; tokens are printed when you seed).

**Sprites** come from the same CDN infinitefusiondex.com uses; configured via
`SPRITE_BASE_URLS`. If art ever stops loading, that env var is where to update
the source.
