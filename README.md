# talim-demo


## Accounts and the server

Sign-up, login, parent <-> student links, purchases and notices are handled by a small Node API in `server/` (no extra packages).

- `npm run dev` (and `npm run preview`) starts the site **and** the API together, so any browser or device that opens the site shares the same accounts. For other devices on your Wi-Fi: `npm run dev -- --host`.
- Production: `npm run build`, then `npm start` (port `3000`, change with `PORT`). One process serves the site and the API. It needs a host that runs Node (a VPS, Render, Railway...), not a static-only host.
- Data is saved in `server/data/db.json` (ignored by git). Back this file up, it holds every account. Use `TALIM_DATA=/path/to/db.json` to keep it somewhere else.
- Passwords are hashed with scrypt on the server. The login lives in an HttpOnly cookie. Behind a reverse proxy (nginx, Render...) set `TRUST_PROXY=1` so login limits use the real visitor IP, and serve the site over https.
- To move to a real database later, replace `load` / `save` in `server/api.js`; the pages only talk to `src/lib/api.js`.
