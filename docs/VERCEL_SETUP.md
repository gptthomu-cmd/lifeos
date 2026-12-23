# Vercel Setup Guide (`apps/web`)

1. Open [vercel.com/new](https://vercel.com/new) and import `gptthomu-cmd/lifeos` (make sure the repo visibility on GitHub is **Private**).
2. **Critical:** Click **Root Directory -> Edit** and select **`apps/web`** (Framework Preset automatically switches to **Next.js**).
3. Click **Deploy** to get your live HTTPS `*.vercel.app` URL.
4. Enable **Environment Variables** (`Production` and `Preview` kept separate):
   - `BACKEND_INTERNAL_URL`: Your HTTPS FastAPI backend URL (no trailing slash).
   - `NEXT_PUBLIC_APP_URL`: Your `https://your-app.vercel.app` URL (for `sitemap.xml`).
5. Never put `DATABASE_URL`, `SECRET_KEY`, or API keys in `NEXT_PUBLIC_*` variables.
