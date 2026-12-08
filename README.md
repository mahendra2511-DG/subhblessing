# SubhBlessing — website + private studio for Shubhra

One site, two faces:

| URL | Who sees it | What it is |
|---|---|---|
| `/` | Everyone | Public page: about Shubhra, services, approved reviews, video testimonials, booking form, review form |
| `/login` (or `/admin`) | Shubhra | Admin login |
| `/studio/` | Admin only | Full studio: readings, all decks, Shub AI, clients, payments, revenue dashboard, appointments, booking requests, review approval, journal, learn mode |

Visitors who open `/studio/` are sent to the login page. The studio files live in `private/` and are only served after login.

## Default login

- Username: `shubh`
- Password: `shubh@1234`

**Change it before sharing the site**: set `ADMIN_USERNAME` / `ADMIN_PASSWORD` in Vercel (see below).

## Deploy (GitHub → Vercel)

1. Create a new GitHub repo and upload everything in this folder (keep the folder structure: `api/`, `public/`, `private/`, `package.json`, `vercel.json`). If you are replacing the old SubhBlessing repo, delete the old files first. This version has a new structure.
2. On vercel.com → **Add New → Project** → import the repo. Framework preset: **Other**. Leave build settings empty. Click Deploy.
3. **Storage (needed for bookings, reviews, client data, sync):** project → **Storage** → **Create** → **Blob** → choose **Private** access → connect it to this project. This adds `BLOB_READ_WRITE_TOKEN` automatically.
4. **Environment variables** (project → Settings → Environment Variables):

| Name | Required | Value |
|---|---|---|
| `ANTHROPIC_API_KEY` | For Shub AI | Your key from console.anthropic.com |
| `SESSION_SECRET` | Recommended | Any long random text (40+ characters) |
| `ADMIN_USERNAME` | Optional | New admin username |
| `ADMIN_PASSWORD` | Recommended | New admin password |
| `MODEL_DEFAULT` / `MODEL_QUICK` / `MODEL_COMPLEX` | Optional | Override AI models (defaults: claude-sonnet-5-5, claude-haiku-5-5, claude-opus-5-5) |

5. **Redeploy** (Deployments → ⋯ → Redeploy) so the new variables take effect.

## How it works

- **Bookings:** visitors fill the booking form → it appears in the studio under *Home* and *Appointments* as a request → Shubhra clicks *Accept* (creates the client + appointment) or *Start reading*.
- **Reviews:** visitors submit a review → it waits in the studio → it only appears on the public page after Shubhra clicks *Approve*.
- **Video testimonials:** Shubhra adds them herself from the studio (upload limit about 4 MB per file; for longer videos paste a YouTube/Instagram link). Placeholders show until then.
- **Data sync:** all studio data (clients, readings, payments, appointments, journal) is saved to the private Blob store, so it is the same on phone and laptop. The sync badge in the sidebar shows the status.
- **Dashboard:** revenue, profit, average per session, pending payments, repeat clients, lifetime value, gender and age split, sources, services, cities, busiest days and more, by month / quarter / year / all time. CSV export included.
- **AI:** only the logged-in admin can use Shub AI. Each question costs a small amount on the Anthropic account.

## Notes

- Without the Blob store the public page still works, but bookings and reviews cannot be saved.
- Card images: 1909 Rider-Waite-Smith deck and Tarot de Marseille (public domain).
- Use Shubhra's photo only with her permission.
