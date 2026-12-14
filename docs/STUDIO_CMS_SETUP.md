# SB Floristry Studio CMS — Setup & Staff Guide

The Studio CMS lives inside `/studio/` and `/studio/content/` on your live site (`https://www.sbfloristry.co.uk/studio/`). Staff sign in once via email one-time PIN (Cloudflare Access) and can edit all site copy, photos, focal points, testimonials, SEO metadata, and delivery settings without touching code.

Every publish creates a single atomic commit on GitHub, which triggers Cloudflare Pages to rebuild and publish the updated static site in roughly 60 seconds.

---

## 1. One-Time Production Setup

Complete these three steps once before inviting staff to edit the live site.

### Step A — Create a GitHub Fine-Grained Personal Access Token

1. Sign in to GitHub with access to `jsofficesolutions/SB-Floristry`.
2. Open **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**.
3. Configure:
   - **Token name:** `SB Floristry Studio CMS`
   - **Resource owner:** `jsofficesolutions`
   - **Expiration:** Choose a renewal date you will remember (e.g. 1 year) or custom policy.
   - **Repository access:** Select **Only select repositories** → `jsofficesolutions/SB-Floristry`.
   - **Repository permissions:**
     - **Contents:** `Read and write` *(required to commit updated JSON files & uploaded photos and to list media/history)*
     - **Metadata:** `Read-only` *(selected automatically)*
4. Generate the token and copy it immediately (you will paste it into Cloudflare Pages as `GITHUB_TOKEN`).

---

### Step B — Set Up Cloudflare Zero Trust Access (Staff Login)

1. Open the **Cloudflare Dashboard → Zero Trust**.
2. Go to **Settings → Custom Pages / General** and note your **Team domain** (for example `sbfloristry.cloudflareaccess.com` — omit `https://` when entering env vars, though the verifier handles both).
3. Go to **Access → Applications → Add an application → Self-hosted**.
4. Configure the application:
   - **Application name:** `SB Floristry Studio`
   - **Session Duration:** e.g. `24 hours` or `7 days`
   - **Application domain(s):** Add paths on your live domain:
     - `www.sbfloristry.co.uk` with path `/studio*`
     - `www.sbfloristry.co.uk` with path `/api/cms*`
     - `www.sbfloristry.co.uk` with path `/api/payment-links*`
     *(Also add path rules or a matching policy for your apex domain and `*.pages.dev` preview URLs so staging deployments are equally protected.)*
5. Add an **Allow Policy** (e.g., `Studio Staff`):
   - **Action:** `Allow`
   - **Include rule → Emails:** add Sonja's, Biljana's, and your admin email addresses.
   - *(One-time PIN email login works out of the box with no extra identity provider needed.)*
6. Save the application and copy its **Application Audience (AUD) Tag** from the application's **Overview** tab.
7. **(Recommended Edge Hardening):** In **Cloudflare Dashboard → Security → WAF → Rate limiting rules**, add a rate limit on `/api/*` (for example 30–60 requests per minute per IP) and keep a strong `STUDIO_PASSCODE` in Cloudflare Pages secrets as defence-in-depth for payment link generation.

---

### Step C — Add Environment Variables in Cloudflare Pages

Open **Cloudflare Dashboard → Workers & Pages → SB Floristry → Settings → Environment variables** and add these variables to **Production** (and **Preview** if desired):

| Variable | Secret? | Example / Value | Notes |
| --- | --- | --- | --- |
| `GITHUB_TOKEN` | Yes (Encrypt) | `github_pat_...` | Fine-grained PAT from Step A |
| `GITHUB_OWNER` | No | `jsofficesolutions` | Defaults to `jsofficesolutions` if omitted |
| `GITHUB_REPO` | No | `SB-Floristry` | Defaults to `SB-Floristry` if omitted |
| `GITHUB_BRANCH` | No | `editorial-refinements-2026-12-01` | Target branch for commits & deploys; keep in sync with your Cloudflare Pages production branch |
| `CF_ACCESS_TEAM_DOMAIN` | No | `yourteam.cloudflareaccess.com` | Zero Trust team domain from Step B |
| `CF_ACCESS_AUD` | No | `a1b2c3d4...` | Application Audience (AUD) Tag from Step B |

> **Important:** After adding or changing environment variables in Cloudflare Pages, trigger a fresh deployment (or push an empty commit) so the live Pages Function picks them up.

### Security Verification Checklist

- All `/studio*` pages (`index.astro`, `content.astro`, `create-payment.astro`) and all `/api/cms/*` and `/api/payment-links/*` routes verify the Cloudflare Access RS256 JWT (`Cf-Access-Jwt-Assertion` header or `CF_Authorization` cookie) against `https://<CF_ACCESS_TEAM_DOMAIN>/cdn-cgi/access/certs` and check `aud`, `iss`, and `exp`.
- In production (`import.meta.env.DEV` is `false`), if `CF_ACCESS_TEAM_DOMAIN` or `CF_ACCESS_AUD` is missing, `/studio/*`, `/api/cms/*`, and `/api/payment-links/*` fail closed with HTTP `500` rather than allowing anonymous access.
- State-changing `POST` endpoints verify `Origin` / `Referer` and `Sec-Fetch-Site` headers against the request origin (CSRF protection).
- Payment link creation/deletion/listing/email APIs use constant-time SHA-256 comparison for `STUDIO_PASSCODE`, and emailed client URLs must point to `/client-payment/` on your domain.
- `/studio*` and `/api/*` always return `Cache-Control: no-store` and `X-Robots-Tag: noindex, nofollow`; `/client-payment/*` additionally enforces `Referrer-Policy: no-referrer`; `public/robots.txt` disallows `/studio/` and `/api/`.

---

## 2. Staff Quick-Start Guide (Sonja & Biljana)

### Opening Studio

1. Visit **`https://www.sbfloristry.co.uk/studio/`**.
2. Enter your email address when Cloudflare prompts you, then paste the 6-digit code sent to your inbox.
3. Click **Open Content Manager** (or go straight to `/studio/content/`).

You will see the **SB Floristry Studio** workspace with four tabs at the top:

- **Visual Editor** — click directly on the live website to edit text and photos in context
- **Dashboard** — browse every page, global setting, testimonial, and SEO description in clean forms
- **Media Library** — view, upload, and manage studio photographs
- **History** — view past publishes and restore an earlier version if needed

---

### Editing in Visual Mode (Recommended)

1. Choose a page from the dropdown at the top-left (for example **Home**, **Bespoke Bouquets**, **Weddings & Events**, **Locations**, etc.) and toggle **Desktop / Mobile** to preview different screen widths.
2. **Hover & click any text, headline, button, or photograph** on the page — the right-hand Inspector opens straight to that field.
   - **Tip:** Double-click any text element inside the preview to type directly on the page.
   - **Tip:** Click a photo to swap it from the Media Library, upload a new photo (automatically resized and optimised in your browser before uploading), or drag the **Focal Point** dot so the main flowers stay centred in tall or square crops.
3. Unsaved edits stay highlighted as **Pending Changes** in your browser until you publish — you can edit multiple pages (plus Header/Footer links or Testimonials) before publishing once.

---

### Editing Global Chrome, Testimonials, Locations & Delivery Settings

Use the **Dashboard** tab (or click shared Header/Footer items in Visual Mode):

- **Header, Footer & Brand (`Site Settings`)**: Navigation links, Instagram URL, Studio phone/email/city, footer tagline, and schema details.
- **Testimonials (`Testimonials Section`)**: Turn client testimonials on/off site-wide and edit quotes, authors, and locations.
- **Delivery Config (`Delivery & Postcodes`)**: Allowed Essex/London postcode prefixes (e.g. `CM`, `SS`, `E`, `IG`, `RM`), free delivery threshold (`£60`), and standard delivery fee (`£4.99`).
- **Locations (`Locations Directory`)**: All covered Essex & London town pages (`/locations/brentwood/`, `/locations/chelmsford/`, etc.) and local delivery messaging.
- **SEO Preview**: Every page includes a Google Search snippet preview showing how your Meta Title and Meta Description will look in search results.

---

### Publishing Your Changes

1. Click **Review & Publish** in the top bar.
2. Add a short note describing your update (for example `"Updated Autumn wedding gallery photos"`).
3. Click **Publish Changes**.
4. Wait ~60 seconds for Cloudflare Pages to finish rebuilding, then refresh the live page to see your updates.

---

### Undoing or Restoring a Change

1. Open the **History** tab.
2. Review recent publishes with their timestamp, author, and description.
3. Click **Restore** on a previous version (or restore a single page from a commit) and confirm. Studio creates a safe revert commit and republishes automatically.

---

## 3. Local Development Mode

When running `npm run dev` locally:

- If `CF_ACCESS_AUD` is not set, Studio automatically authenticates as `local-studio@sbfloristry.co.uk`.
- If `GITHUB_TOKEN` is not set (or `CMS_STORAGE_MODE=local`), reading, uploading photos (`public/images/...`), publishing edits (`src/data/cms/...`, `src/config/delivery.json`), and history/revert all operate directly against your local repository and Git history without touching GitHub remotely.
