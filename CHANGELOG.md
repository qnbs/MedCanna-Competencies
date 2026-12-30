# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- `AGENTS.md` as the single source of truth for contributor and agent rules (`.github/copilot-instructions.md` now points to it)
- Pull-request CI workflow (`.github/workflows/ci.yml`), weekly security audit workflow (`.github/workflows/audit.yml`), and Dependabot configuration (`.github/dependabot.yml`)
- ESLint (TypeScript, React Hooks, `jsx-a11y`), Prettier configuration, Vitest + React Testing Library, and Playwright E2E smoke tests
- `.nvmrc` (`26.15.1`) and `engines.node` (`>=22.0.0`) in `package.json`

### Security

- Updated `es-toolkit` to resolve GHSA-mc5p-3gj7-h877 (`npm audit --audit-level=high` reports 0 vulnerabilities)
- Pinned all GitHub Actions in workflows by full commit SHA with least-privilege job permissions, and gated Pages deployment behind full CI verification
- Service worker no longer deletes foreign CacheStorage caches on the shared GitHub Pages origin (only obsolete `medcanna-*` caches), handles only same-origin GET requests below `/MedCanna-Competencies/`, never serves HTML for missing assets, skips non-OK/`no-store` responses. Cache bumped to `medcanna-v2`. Regression tests in `tests/sw.test.mjs` (`npm test`).
- Refreshed the npm lockfile within existing semver ranges: protobufjs 7.6.6, ws 8.23.4, brace-expansion, minimatch, vite 6.4.6, postcss 8.5.35, @babel/core 7.29.21 and others. `npm audit` reports 0 vulnerabilities. Browser bundle does not include protobufjs or ws.

### Fixed

- Added missing `nav.references` translation key in EN and DE
- Enabled `noUncheckedIndexedAccess` in `tsconfig.json` and guarded indexed array accesses
- Made expandable competency point headers accessible `<button type="button">` elements with `aria-expanded`
- Made `npm test` compatible with Node 22, 24, and 26 by targeting `tests/sw.test.mjs` explicitly alongside Vitest
- Language selection now persists across page reloads via `localStorage` (LanguageContext)
- Translation lookup (`t()`) no longer crashes on undefined nested paths — safe null-check added
- Help page feature guides and FAQ fully internationalized (EN/DE) via `t()` translation system
- Quiz component guards against empty quiz data to prevent runtime crash
- Gemini prompt-injection mitigation: user messages wrapped in `<user_message>` delimiters with system-level safety instruction
- Simulation `evaluateTreatment()` now returns `'warning'` status when drug interactions are not identified, instead of contradictory `'success'` with warning issues
- Settings API key input now validates minimum length before saving, with user feedback for invalid keys

### Changed

- Migrated package management from `npm` to `pnpm` (`pnpm-lock.yaml`, hardened `pnpm-workspace.yaml` with 72h release cooldown, strict peers, trust policy, and explicit `allowBuilds`)
- Updated toolchain and runtime dependencies (Vite 8.4, `@vitejs/plugin-react` 6.4, React 19.3, Recharts 3.11, Lucide React 1.96, `@google/genai` 1.52, TypeScript 5.9)
- Formatted codebase with Prettier and enforced `npm run format:check` in CI and Pages deployment workflows
- `LanguageContext` now syncs across browser tabs via `StorageEvent` listener
- Settings `keySaveStatus` type extended to include `'invalid'` state with amber UI feedback

## [1.0.0] - 2025-01-01

### Added

- **Curriculum Explorer**: Interactive viewer for all 6 JAMA 2025 consensus competency domains with 26 subcompetencies, search, learning objectives, key takeaways, evidence levels, clinical pearls, and citations
- **Clinical Dosing Simulator**: 4 evidence-based patient cases (EN/DE) with EHR-style interface, CYP450 interaction checks, treatment planning (product/route/dose/terpene), outcome graphs, and follow-up branching
- **Plant Pharmacology Guide**: 8 compounds (THC, CBD, CBG, Myrcene, Limonene, Pinene, Cannaflavin A, Quercetin) with full PK/PD profiles, therapeutic effects, entourage roles, and boiling point visualization
- **AI Competency Tutor**: Gemini-powered chat grounded in full competency curriculum with citation requirements, refusal logic, and bilingual support
- **Quiz Mode**: 19+ MCQs per language with domain mapping, detailed explanations, progress tracking, and score summary
- **References Component**: Searchable reference list with domain/tag filtering
- **Dashboard**: Radar chart overview of competency framework with navigation to all tools
- **Full EN/DE Bilingual Support**: Context-based language switching with `LanguageProvider` and `t()` translation system
- **Secure API Key Management**: Runtime-only key entry, XOR-obfuscated IndexedDB storage, no build-time secrets
- **PWA Support**: Service worker (network-first), manifest, offline fallback, installable
- **GitHub Pages Deployment**: Automated CI/CD via GitHub Actions (typecheck → build → deploy)
- **SPA Routing**: State-driven navigation via `ViewState` union type, 404.html fallback for GitHub Pages
- **Responsive Mobile-First Design**: Sticky mobile nav, master-detail toggles, Tailwind CSS
- **Accessibility**: Skip-to-content link, ARIA labels, semantic HTML, keyboard support
- **Settings Panel**: Language toggle, API key management, data clearance
- **Help & Guide**: Navigation guide and FAQ (bilingual)

### Technical

- React 19 + TypeScript (strict mode) + Vite 6
- Code-splitting: react / recharts / application chunks
- No external state management — local `useState`/`useEffect` pattern
- Citation-ready type system (`types.ts`) with evidence levels, clinical pearls, drug interactions

[Unreleased]: https://github.com/qnbs/MedCanna-Competencies/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/qnbs/MedCanna-Competencies/releases/tag/v1.0.0
