# THOMU Life OS — Environment Variables Reference

## Root / Backend (`.env`, never commit to Git)
| Variable | Local Windows Default | Ubuntu Production Example |
| :--- | :--- | :--- |
| `DATABASE_URL` | `sqlite:///./thomu_life_os.db` | `postgresql+psycopg://thomu_app:PASS@127.0.0.1:5432/thomu_life_os` |
| `SECRET_KEY` | Auto-generated 48+ chars | Random 48+ char secret (`secrets.token_urlsafe(48)`) |
| `OLLAMA_BASE_URL` | `http://127.0.0.1:11434` | `http://127.0.0.1:11434` |
| `OLLAMA_DEFAULT_MODEL` | `qwen2.5:7b` | `qwen2.5:7b` |
| `CORS_ORIGINS` | `http://localhost:3000` | `https://your-app.vercel.app` |

## Frontend (`apps/web/.env.local` or Vercel Environment Variables)
| Variable | Local Default | Vercel Production Value |
| :--- | :--- | :--- |
| `BACKEND_INTERNAL_URL` | `http://127.0.0.1:8000` | Your Ubuntu backend HTTPS proxy URL (no trailing slash) |
