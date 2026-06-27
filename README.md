# Case records site

A private reference tool for organizing timeline entries, documents, agency contacts, and EPRN tracking across two matters. Built the same way as `wall-settings-server`: plain Node `http` server, zero npm dependencies, using the built-in `node:sqlite` module.

**This is a private tool, not a public case page.** The site has no login — it relies on the deploy URL being unlisted and not shared or linked publicly. Treat the URL itself as the password.

## What's inside

```
matthew-case-site/
  server.js          # the whole backend — static file server + JSON API
  public/
    index.html        # overview
    timeline.html      # dated entries, filterable by case
    documents.html     # document log (not the files themselves — what exists & where)
    contacts.html      # agency contact log
    eprns.html         # evidence preservation notice tracker
    css/style.css
    js/app.js
  data/               # sqlite db lives here at runtime (auto-created)
```

## Running locally

No `npm install` needed — zero dependencies.

```bash
node server.js
```

Visit `http://localhost:3000`. The database file is created automatically at `data/case.db` on first run.

## Deploying to Render

Same steps as `wall-settings-server`:

1. **Push this folder to a new GitHub repo** (private repo recommended, given the content):
   ```bash
   cd matthew-case-site
   git init
   git add .
   git commit -m "Initial case records site"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git
   git push -u origin main
   ```

2. **Create a new Web Service on Render** (render.com):
   - Connect your GitHub account if not already connected
   - Select the new repo
   - **Environment**: Node
   - **Build command**: (leave blank — no dependencies to install)
   - **Start command**: `node server.js`
   - **Instance type**: Free tier is fine to start

3. **Add a persistent disk** (important — without this, the SQLite database resets every time Render restarts the service):
   - In the Render dashboard, go to your service → "Disks"
   - Add a disk, mount path: `/opt/render/project/src/data`
   - Size: 1 GB is more than enough

4. **Set the unlisted URL**: Render will assign something like `https://case-records-xyz123.onrender.com`. Don't customize it to anything identifiable (avoid putting "Matthew Lemmon" or similar in the subdomain). Don't link it anywhere public.

5. **Deploy.** Render will build and start the service automatically on push. Future `git push` to `main` will auto-redeploy.

## Notes

- No authentication is built in. If you want a basic password gate later, the simplest option is HTTP Basic Auth added at the top of `server.js`, or a Render-level option — ask if you want this added.
- The "case_tag" field separates entries between the two matters (`felony_impound` and `littering`). Both share the same database; the frontend filters by tag.
- Document entries store metadata only (date, category, description, optional link) — actual files aren't uploaded through this tool. Use a separate private cloud folder (e.g. Google Drive) for the files themselves and paste the share link into the "Link" field if useful.
