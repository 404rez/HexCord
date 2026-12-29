# Larp plugin

Gives your own Discord profile any badges, username, account date, connections and extra accounts you like. Only you can see it, unless you share it.

If you use Bytecord, you already have this plugin. You don't need this zip.

## What you need
Vencord built from source. The normal Vencord installer can't add your own plugins.
- [Git](https://git-scm.com) and [Node.js](https://nodejs.org)
- pnpm: run `npm i -g pnpm`

## How to add it
1. Get Vencord, if you don't have the source yet:
   ```
   git clone https://github.com/Vendicated/Vencord
   cd Vencord
   pnpm install --frozen-lockfile
   ```
2. In the Vencord folder, make a folder called `userplugins` inside `src`. Put the `larp` folder in it, so you get `src/userplugins/larp/index.tsx`.
3. Close Discord fully, then run:
   ```
   pnpm build
   pnpm inject
   ```
4. Open Discord, go to Settings, Plugins, and turn on **Larp**. Restart Discord when it asks.

Open Larp's settings to pick your badges and names.

## Good to know
- "Share my Larp" adds hidden text to the end of your About Me. Other people with this plugin see your Larp if they choose to. "Stop sharing" takes it out again.
- A Roblox username you add is looked up at Roblox, so its link works.
- Discord doesn't allow client mods, so using any of them is at your own risk.
- Made and tested with Vencord 1.15.23. A later Discord or Vencord update can break it.

## Licence
GPL-3.0-or-later, like Vencord. See LICENSE. You can share and change it, but keep the licence and the source with it.
