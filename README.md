# Pink Bridge

[![CI](https://github.com/marcoojea/pink-bridge/actions/workflows/ci.yml/badge.svg)](https://github.com/marcoojea/pink-bridge/actions/workflows/ci.yml) [![Accessibility audit](https://github.com/marcoojea/pink-bridge/actions/workflows/a11y-demo.yml/badge.svg)](https://github.com/marcoojea/pink-bridge/actions/workflows/a11y-demo.yml) [![Licence: MIT](https://img.shields.io/badge/licence-MIT-blue)](LICENSE)

[Versión en español](README.es.md)

**Stop new accessibility problems from reaching your website, even if you cannot fix the old ones yet.**

Pink Bridge audits a page or a small site in a real browser and compares it with a saved baseline. Your pull request fails only when it adds a new serious problem. The ones you already had stay on the list, without blocking anyone.

**[Try the demo](https://marcoojea.github.io/pink-bridge/?lang=en)** (read-only, sample data) · [Example report](https://marcoojea.github.io/pink-bridge/demo/analyses/8b03143f-5222-4fe3-a061-81ac18f35351/report-images.en.html)

![Screenshot of a page with numbered problems next to the list: a button that doesn’t say what it does and an image without a description](docs/img/en-problems.png)

## Use it in your repository

Create `.github/workflows/accessibility.yml` and change the address:

```yaml
name: Accessibility
on: [pull_request, workflow_dispatch]

permissions:
  contents: read

jobs:
  audit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: marcoojea/pink-bridge@v0.1.0
        with:
          url: https://staging.example.com
          write-baseline: pink-bridge-report/baseline.json
      - uses: actions/upload-artifact@v7
        if: always()
        with:
          name: accessibility-report
          path: pink-bridge-report
```

1. Run it once. Download the `accessibility-report` artifact and commit its `baseline.json` as `.github/a11y/baseline.json`.
2. Replace the `write-baseline` line with `baseline: .github/a11y/baseline.json`.

From then on, the job fails when a new serious or critical problem appears. The summary shows up in the run, and the full HTML report is in the artifact.

| Input            | What it does                                                     | Default              |
| ---------------- | ---------------------------------------------------------------- | -------------------- |
| `url`            | Public page to audit                                             |                      |
| `baseline`       | Baseline to compare with. The job fails if there are new issues  |                      |
| `write-baseline` | Saves the current result as a baseline                           |                      |
| `min-impact`     | Severity that fails: `critical`, `serious`, `moderate`, `minor`  | `serious`            |
| `max-pages`      | Pages of the same site to audit, 1 to 10                         | `1`                  |
| `report`         | Folder for `report.html` and `report.json`                       | `pink-bridge-report` |
| `language`       | `en` or `es`                                                     | `en`                 |
| `comment`        | `true` comments on the pull request (not in `v0.2.0` or earlier) | `false`              |

With `comment: true` and a baseline, Pink Bridge leaves one comment on the pull request with the new problems and the ones that are gone, and updates it on every push. The job needs `pull-requests: write` under `permissions`. Pull requests from forks get no comment, because GitHub gives them a read-only token.

## Use it on your computer

With [Node 24](https://nodejs.org/en/download) installed:

```bash
git clone https://github.com/marcoojea/pink-bridge.git
cd pink-bridge
npm start
```

It opens in your browser, you type your website address and that is it. On a Mac, next time just double-click `Pink Bridge.command`. The first run takes a few minutes because it downloads the browser used for the checks.

With Docker:

```bash
git clone https://github.com/marcoojea/pink-bridge.git
cd pink-bridge
docker compose up --build   # http://127.0.0.1:8080
```

Or only from the terminal:

```bash
npm ci && npm run build:shared && npx playwright install chromium
npm run cli -- audit https://example.com --lang en --report my-report
```

## What you get

- **Plain language.** Each problem says what it means, where it is and how to fix it, in English or Spanish.
- **Three screen sizes.** Site audits check every page on mobile, tablet and desktop.
- **More than axe-core.** Site audits also look for broken links, failed resources and console errors. They never fill in or submit forms.
- **Two honest lists.** What the tool can prove is kept apart from what a person has to review.
- **Instructions for a coding assistant.** Export the problems for Claude Code or Codex, with the text of the page marked as untrusted data.

## Accessible itself

The interface is tested against WCAG 2.2 AA rules with axe-core on every change, in light and dark mode and at 320 px, and its main flows are tested with the keyboard alone. The author has also gone through it with VoiceOver, without finding problems. People who use a screen reader every day have not tested it yet.

## What it does not do

- It does not certify that a site meets WCAG. Automated tests find only some of the problems.
- It only audits public pages: no login, no `localhost`, no private networks. This is on purpose, and it [protects against SSRF](docs/referencia.md#seguridad).
- “Resolved” means that a problem no longer appears, not that somebody verified the fix.
- The web interface is meant for local or internal use. It has an optional access token, but no user accounts.

## How it is built

TypeScript (strict) in a monorepo: React 19 and Vite, Fastify 5, SQLite, Zod as the shared contract, Playwright and axe-core. Unit, integration and end-to-end tests run on every pull request.

- [Technical reference](docs/referencia.md): configuration, API, security and limits (in Spanish)
- [What the demo page fails on purpose](docs/fixture-catalog.md) (in Spanish)
- [Contributing](CONTRIBUTING.md) · [Security policy](SECURITY.md) · [Changelog](CHANGELOG.md) · [MIT licence](LICENSE)
