# Security Policy

## Supported Version
THOMU Life OS `main` branch (`v1.0+`).

## Reporting a Vulnerability
Do **not** open a public GitHub issue for security vulnerabilities, exposed credentials, or access-control bugs.
Contact the repository owner directly via private channels.

## Secret Hygiene
- Never commit `.env`, `.env.local`, `.env.production`, database dumps, or private documents.
- Keep `SECRET_KEY`, `DATABASE_URL`, and API keys strictly in environment configuration (Vercel Environment Variables / Ubuntu `.env`).
