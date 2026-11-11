# Production packaging

This shareable copy keeps the production `Dockerfile`, nginx config, and Compose files.

Automatic GitHub Actions jobs that built or pushed the production image, connected to a server, initialised a server, or issued a certificate were removed, along with helper scripts used only by those jobs.

Local setup is in `README.md`. Quality checks (lint, typecheck, tests, build) remain in `.github/workflows/ci.yml`.
