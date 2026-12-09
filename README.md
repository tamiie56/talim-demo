# talim-demo


## Accounts and the server

Sign-up, login, parent <-> student links, purchases and notices are handled by a small Node API in `server/`. Everything is stored in **Neon Postgres**; the tables are created automatically the first time the API runs.

### Local
1. Create a Neon project (neon.tech) and copy the connection string.
2. `cp .env.example .env` and paste it as `DATABASE_URL`.
3. `npm install`, then `npm run dev` (starts the site **and** the API). For other devices on your Wi-Fi: `npm run dev -- --host`.

### Deploy on Vercel
1. Push the project to GitHub and import it in Vercel (Framework: Vite, it is detected from `vercel.json`).
2. In the Vercel project: **Storage** -> **Create Database** -> **Neon** -> connect it to the project. This adds `DATABASE_URL` for you.
3. Redeploy. The API runs from `api/[...path].js`, the site is served from `dist/`.

### Other Node hosts
`npm run build`, then `DATABASE_URL=... npm start` (port `3000`, change with `PORT`). Behind a reverse proxy set `TRUST_PROXY=1` so login limits use the real visitor IP, and serve the site over https.

### Notes
- Passwords are hashed with scrypt on the server. The login lives in an HttpOnly cookie.
- Login/signup rate limits are stored in the database, so they hold across serverless instances.
- Tables are defined in `server/schema.js`; the pages only talk to `src/lib/api.js`.
