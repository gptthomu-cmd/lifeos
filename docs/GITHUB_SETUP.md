# GitHub Repository & Security Setup

- **Repository:** `https://github.com/gptthomu-cmd/lifeos` (`main` default branch).
- **Visibility Action Required:** Open GitHub Repository **Settings -> General -> Danger Zone -> Change repository visibility -> Make private**.
- **Branch Protection:** Enable branch protection on `main` requiring **THOMU Life OS CI** (`backend-tests` and `frontend-checks`) to pass before merging PRs.
- **Included Files:** `.github/workflows/ci.yml`, `.github/dependabot.yml`, `.github/pull_request_template.md`, `.github/ISSUE_TEMPLATE/bug_report.md`, and root `SECURITY.md`.
