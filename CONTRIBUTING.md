# Contributing to Tiya BG Remover

Thank you for your interest in contributing to **Tiya BG Remover**!

## Development Setup

```bash
npm install
npm run dev
```

## Quality Checks

Before submitting a pull request, run:

```bash
npm run typecheck
npm test
npm run build
```

## Guidelines

- Keep all AI inference client-side; never introduce server-side image uploads in v1.
- Verify open-source licenses before adding any new AI model or npm dependency (avoid AGPL/non-commercial weights).
- Add unit or integration tests for new image processing, validation, or masking utilities.
