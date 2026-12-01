# Tiv Assistant - Wasem (Node + MongoDB + React)

One git repo, one VS Code workspace.

```
client/   React (Vite), deploys to Vercel
server/   Node + Express + Mongoose, deploys to Render
```

Chat page: `/`. Admin page (words, native-speaker review, approved examples): `/#admin`.

## 1. Local setup
1. Install Node 20+ and open `tiv-assistant.code-workspace` in VS Code.
2. Create a free MongoDB Atlas cluster. Create a database user and allow your IP (use 0.0.0.0/0 for now; tighten later). Copy the connection string.
3. `cp server/.env.example server/.env` and fill in `MONGODB_URI`, `ANTHROPIC_API_KEY` and a long random `ADMIN_KEY`.
4. In the VS Code terminal:
   ```
   npm run install:all     # installs root, server and client; creates package-lock.json files
   npm run seed            # loads the 190 starter entries into MongoDB
   npm run dev             # server on :4000, client on :5173
   ```
5. Open http://localhost:5173. Admin: http://localhost:5173/#admin.

## 2. Git
```
git init && git add . && git commit -m "Tiv assistant"
```
Create a GitHub repo, push, and commit the generated `package-lock.json` files.

## 3. Deploy the API on Render
1. New > Blueprint, pick the repo. Render reads `render.yaml` (root directory `server`).
2. Set the secret variables: `MONGODB_URI`, `ANTHROPIC_API_KEY`, `ADMIN_KEY`, and `CLIENT_ORIGIN` (your Vercel URL, no trailing slash; comma-separate several).
3. After deploy, open `https://YOUR-API.onrender.com/api/health`. It should return `{"ok":true}`.
4. Free Render services sleep after inactivity, so the first message after a quiet period can take about a minute.
5. In Atlas, make sure the network allowlist lets Render connect.

## 4. Deploy the client on Vercel
1. New Project, import the same repo, set **Root Directory** to `client`. Vite is detected automatically.
2. Add the environment variable `VITE_API_URL` = your Render URL (no trailing slash).
3. Deploy, then put the Vercel URL into `CLIENT_ORIGIN` on Render and redeploy the API.

## How answers are made
Each message: the server finds matching entries in the `entries` collection (exact Tiv word, word inside a phrase,
prefix, or English word), adds the latest 20 approved examples, and asks Claude to answer in Tiv without inventing words.
Native speakers tick "Checked" on words in the admin page, and turn good corrections into approved examples.

## Before going public
- Get permission from Tiv Language Learning, Omniglot (Simon Ager) and the Bible Society of Nigeria for their material.
- Have a native speaker test 50 or more real questions.
- Keep the health, legal and money warning on the page.
