# Hisham Al-Sayed Mahmoud — Portfolio + Admin Panel

Public site: plain HTML + CSS + vanilla JS (no framework, no build step), English + Arabic (RTL).
Admin panel (`/admin/`): vanilla JS, served by a small Node.js + Express server that also serves the site.
The site reads **all** of its content from `data/content.json`, which the panel writes — so every change made in the panel appears on the website.

## Run locally

```bash
npm install
npm run set-password     # asks for a password (min 10 chars); writes ADMIN_PASSWORD_HASH + SESSION_SECRET to .env
npm start                # site: http://localhost:3000    panel: http://localhost:3000/admin/
```

Requires Node 20+. `.env` is git-ignored; `.env.example` lists the variables (`PORT`, `NODE_ENV`, `ADMIN_PASSWORD_HASH`, `SESSION_SECRET`).

## Log in to the panel

Open `/admin/` and use the password you set with `npm run set-password`. Only a bcrypt hash is stored (in `.env`). To change it: either re-run `npm run set-password`, or use **Settings → Change password** in the panel (stored hashed in `data/private/admin.json`, takes priority over `.env`). Sessions are signed httpOnly cookies (8 h), with CSRF protection and a login rate limit (5 failed attempts / 15 min).

## What you can manage in the panel

| Area | What it does |
|---|---|
| Profile, contact & site | Hero text, about, key facts, public contact details, profile photo, CV (PDF), site title, SEO description, social image, theme colours |
| Social links, Skills, Projects, Certificates, Education, Experience | Add / edit / delete, show/hide, reorder (drag or ↑ ↓), images where relevant |
| Messages | Inbox of contact-form messages: mark read/unread, delete, reply by email |
| Email settings | How messages are emailed to you (see below) |
| Media library | Upload / replace / delete images and PDFs |
| Settings | Change password, export / import `content.json`, restore one of the last 10 backups |

Edits are kept as a **draft** in the browser until you press **Publish changes**. All text fields are bilingual (EN + AR).

## Contact form & email

Every message is validated on the client and the server, protected by a honeypot field, a minimum-fill-time check and a rate limit (5 messages / hour / IP), and is always saved in **Messages**. To also receive it by email, open **Email settings** in the panel and choose one:

- **SMTP** — host, port, username, password (for Gmail use `smtp.gmail.com`, port 587, and an [app password](https://myaccount.google.com/apppasswords)), plus "send messages to" address.
- **Formspree** — create a form at formspree.io and paste its endpoint (`https://formspree.io/f/xxxx`).
- **Inbox only** — no email; read messages in the panel.

Keys live in `data/private/settings.json` on the server, are never sent to the browser (the SMTP password is write-only) and are never served publicly. Use **Send test email** to check the setup.

## Structure

```
index.html, css/ (tokens.css = all design tokens, style.css), js/ (i18n.js = fixed UI text, main.js = behaviour)
data/content.json      single source of truth for all content (bilingual {en, ar})
data/backups/          last 10 published versions (auto)     data/private/ admin password, email settings, messages (never served)
assets/                cv.pdf, profile.webp, favicon, uploads/ (panel uploads)
admin/                 index.html, admin.css, js/ (api, i18n, state, check, form, media, views, app)
server/                index.js, config.js, schema.js, validate.js, storage.js, auth.js, uploads.js, messages.js, set-password.js
tests/api-smoke.mjs    API / security smoke tests
```

## Design

Tokens (colours, JetBrains Mono, radii, hard "pressed key" shadows, marker underline, motion) are in `css/tokens.css`, taken from the supplied design system and measured on designedtoscale.app: warm paper background, green primary, amber secondary, pastel chips with hard bottom edges. Type sizes are scaled up ×1.3 from the reference for full-width pages and readability. Theme colours can be overridden in the panel (Site settings).

## Free hosting on GitHub Pages (no card needed)

The public site is static, so it runs on GitHub Pages. The dashboard runs only on your own computer (`npm start`); you publish by pushing to GitHub.

1. Create an empty repository on GitHub (the sitemap/robots files assume `Hisham-Alsayyed/portfolio`; edit `robots.txt` and `sitemap.xml` if you pick another name).
2. In the repository: Settings > Pages > Source = **GitHub Actions**.
3. Connect and push once:
   `git remote add origin https://github.com/Hisham-Alsayyed/portfolio.git` then `git push -u origin main`.
4. Edit content in the dashboard (`npm start`, then Publish). To go live, double-click **`publish.bat`** (commits and pushes). The site updates in about a minute at `https://hisham-alsayyed.github.io/portfolio/`.

### Contact form delivered straight to your email
1. Go to https://web3forms.com, enter your email and get the Access Key (free, no card).
2. In the dashboard > Contact details, paste it into **Web3Forms access key** and publish.
3. Messages now arrive in your inbox both on GitHub Pages and locally (locally they are also saved in the Messages page). The key is meant to be public, so it is safe in `content.json`.

Only `index.html`, `css`, `js`, `assets` and `data/content.json` are published; `admin/`, `server/` and `.env` never are.

## Deploying (full server, optional)

The server needs persistent storage for **`data/`** and **`assets/uploads/`**.

- **Render / Railway:** Node web service (build `npm install`, start `npm start`), attach a persistent disk for `data/` and `assets/uploads/`, set `NODE_ENV=production`, `SESSION_SECRET` (long random string) and `ADMIN_PASSWORD_HASH` (printed by `npm run set-password`). HTTPS is provided by the platform; cookies are `secure` in production.
- **VPS:** `npm install`, create `.env`, run with `pm2 start server/index.js` behind nginx/Caddy with HTTPS.
- **Backups:** the panel keeps 10 versions of `content.json` on the same disk; also export from *Settings* regularly and back up `assets/uploads/` and `data/private/`.
- **Static hosting only (GitHub Pages, Netlify drop):** publishes the read-only site (`data/content.json` is used). The panel and contact form need the Node server.

## Tests

```bash
npm start &
PASSWORD=your-admin-password npm test      # add --lockout last (locks login for 15 min)
```

Note: the contact tests are rate limited (5/hour/IP); restart the server to reset.
