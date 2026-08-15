# Deploying the POS system to cPanel

Two separate pieces, deployed differently:

| Piece | What it is | Where it goes on cPanel |
|---|---|---|
| `POS_Backend` | Express + MySQL API | A **Node.js application** (Setup Node.js App), app root **outside** `public_html` |
| `POS_Frontend` | React SPA, built to static files | Plain static files in the domain's document root |

Assumed domains (change to match yours):

- Frontend: `https://pos.afaqmis.com`
- API: `https://api.pos.afaqmis.com`

---

## 0. Before you start

Create the API subdomain first — the Node.js app setup asks for it and it must
already exist.

**cPanel → Domains → Create A New Domain**

- Domain: `api.pos.afaqmis.com`
- Document root: leave whatever cPanel suggests (e.g. `/home/USER/api.pos.afaqmis.com`).
  Passenger takes this over; you will not put files here yourself.

---

## 1. Database

**cPanel → MySQL® Databases**

1. Create a database (e.g. `pos`) — cPanel prefixes it: `afaqhims_pos`.
2. Create a user and a password.
3. **Add User To Database → ALL PRIVILEGES.** Skipping this is the classic
   "access denied for user" at boot.
4. Import your schema via **phpMyAdmin → your DB → Import**.

Note the final prefixed names — they go straight into `DB_USER` / `DB_NAME`.

---

## 2. Backend — create the Node.js application

This is the step that is easy to miss; without it nothing is running and the
API subdomain just shows a cPanel default page.

### 2a. Upload the code

Put the backend **outside** `public_html`, e.g. `/home/USER/pos-backend`.

> Anything under `public_html` is downloadable over HTTP. A backend there
> serves your `.env` — database password, JWT secret — to anyone who guesses
> the URL.

Upload everything from `POS_Backend/` **except**:

- `node_modules/` — cPanel installs these itself, and a Windows-built
  `node_modules` will not work on the server's Linux anyway
- `.git/`

Zip → upload via **File Manager** → **Extract** is much faster than FTP.

### 2b. Create the application

**cPanel → Software → Setup Node.js App → CREATE APPLICATION**

| Field | Value |
|---|---|
| Node.js version | **18.x or newer** (Express 5 requires it — do not pick 14/16) |
| Application mode | `Production` |
| Application root | `pos-backend` (path relative to your home dir) |
| Application URL | `api.pos.afaqmis.com` |
| Application startup file | `server.js` |

`server.js` matters: cPanel pre-fills `app.js`, which does not exist here. A
wrong startup file is a silent failure — the app is "created" but never runs.

Click **CREATE**.

### 2c. Environment variables

Copy `.env.example` to `.env`, fill it in, and upload it to the application
root (`/home/USER/pos-backend/.env`).

> File Manager hides dotfiles by default:
> **Settings → Show Hidden Files (dotfiles)**, or the upload appears to vanish.

Minimum values that must be right:

```ini
NODE_ENV=production
DB_HOST=localhost
DB_USER=afaqhims_pos          # the PREFIXED cPanel user
DB_PASSWORD=...
DB_NAME=afaqhims_pos          # the PREFIXED cPanel database
JWT_SECRET=<long random string>
CORS_ORIGIN=https://pos.afaqmis.com    # the FRONTEND origin, no trailing slash
```

Generate a real secret — don't ship the placeholder:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Alternatively enter the same keys in the Node.js App UI's "Environment
variables" box. `.env` is easier to keep in sync; the app reads either.

### 2d. Install dependencies

In the Node.js App screen, click **Run NPM Install**.

If it errors, use the venv from **Terminal** (the activation command is shown
at the top of the Node.js App page):

```bash
source /home/USER/nodevenv/pos-backend/20/bin/activate && cd /home/USER/pos-backend
npm install --omit=dev
```

> Always activate the venv first. Plain `npm install` uses the system Node,
> builds against the wrong version, and the app fails at startup with
> confusing native-module errors.

### 2e. Verify before moving on

```bash
npm run check
```

This checks, in order: `.env` found, required variables set, MySQL reachable,
schema present, an admin user exists, uploads directory writable — and prints
exactly which one failed. Run it whenever the API misbehaves.

Then click **RESTART** in the Node.js App screen and open:

```
https://api.pos.afaqmis.com/api/health
```

Expected:

```json
{"success":true,"message":"OK","env":"production","uptime":3}
```

If you get that, the backend is live.

### 2f. Create the first login

There is no public signup — a fresh database has no way in:

```bash
npm run create-admin -- --username admin --password "YourStrongPassword"
```

Re-running for an existing username resets that password, which is also the
recovery path if the admin password is ever lost.

---

## 3. Frontend

### 3a. Point it at the API

Edit `POS_Frontend/.env.production` **before building** — Vite bakes these
values into the bundle at build time. Editing them on the server does nothing.

```ini
VITE_API_BASE_URL=https://api.pos.afaqmis.com/api
VITE_API_ORIGIN=https://api.pos.afaqmis.com
VITE_BASE_PATH=/
```

`VITE_API_ORIGIN` is what turns the relative image paths the API returns into
loadable URLs — item images 404 without it.

### 3b. Build

```bash
cd POS_Frontend
npm install
npm run package     # builds, then zips dist/ into deploy/pos-frontend-<stamp>.zip
```

(`npm run build` alone is fine too — then zip `dist/` yourself.)

### 3c. Upload

**File Manager → `public_html` of `pos.afaqmis.com`** → upload the zip →
**Extract**.

The **contents** of `dist/` go in the document root, not the `dist` folder
itself. `index.html` must sit directly in the doc root.

Confirm `.htaccess` came across (Show Hidden Files). It ships from
`POS_Frontend/public/.htaccess` and is what makes deep links work — without
it, `/` loads but refreshing on `/sales/new` returns 404.

---

## 4. Post-deploy checklist

- [ ] `https://api.pos.afaqmis.com/api/health` returns `success: true`
- [ ] `https://pos.afaqmis.com` loads the login page
- [ ] Login works with the admin created in 2f
- [ ] Refresh on a deep link (e.g. `/items`) still works — `.htaccess` present
- [ ] Item images load — `VITE_API_ORIGIN` correct
- [ ] No CORS errors in the browser console — `CORS_ORIGIN` matches the
      frontend origin exactly, scheme included, no trailing slash

---

## Redeploying

**Frontend** — rebuild and re-upload; nothing else. Asset filenames are
fingerprinted and `index.html` is sent no-cache, so users pick up the new
build on their next load.

**Backend** — upload changed files, then **RESTART** in Setup Node.js App.
Node caches modules in memory; without a restart the old code keeps serving.

Uploaded item images live in `uploads/`. If you redeploy by replacing the
whole folder, they are lost — either preserve `uploads/` across deploys, or
set `UPLOAD_DIR` to a path outside the app root, e.g.:

```ini
UPLOAD_DIR=/home/USER/pos-uploads
```

---

## Troubleshooting

**"We're sorry, but something went wrong" / 503 on the API**
Passenger caught a startup crash. The real error is in
`/home/USER/pos-backend/stderr.log` — the app logs exactly which env var or DB
value is wrong. Also check **cPanel → Errors**.

**App won't start, no useful error**
Startup file is not `server.js`, or Node version is below 18.

**`ER_ACCESS_DENIED_ERROR` at boot**
`DB_USER`/`DB_NAME` are missing the cPanel account prefix, or the user was
never added to the database with ALL PRIVILEGES.

**`npm install` fails compiling a native module**
Confirm the venv was activated. This project deliberately has no native
dependencies — `bcrypt` was removed in favour of pure-JS `bcryptjs`, since
node-gyp builds routinely fail on shared hosting.

**Frontend loads, every API call fails**
Open devtools → Network. Calls going to `localhost:5000` mean the build used
the wrong env — fix `.env.production` and rebuild. A CORS error instead means
`CORS_ORIGIN` on the backend doesn't match the frontend origin.

**Refreshing a sub-page 404s**
`.htaccess` missing from the doc root — it's a hidden file, re-upload it.

**Changes to `.env` seem ignored**
Restart the app. Environment is read once at boot.
