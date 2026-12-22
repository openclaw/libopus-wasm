# Testing libopus-wasm

After installing the [build prerequisites](../docs/building.md), run the checks against a fresh WASM module.

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm exec vitest run --coverage
pnpm typecheck
pnpm test:integrations
pnpm size:check
pnpm docs:build
```

Vitest uses the generated module from the build. `pnpm test` rebuilds it first.
The lifecycle tests instrument real libopus calls to simulate failed allocations,
heap growth and partial initialization. These checks cover failures that a
successful roundtrip cannot reproduce.

The integration check feeds fragmented Ogg pages through Prism and compares the
result with raw packet decoding. It also checks cleanup after an invalid packet.

## Browser and installed package

```sh
pnpm exec playwright install chromium
pnpm exec playwright test
```

The Chromium tests exercise a module Worker and an AudioWorklet using a synthetic
tone. They do not access a microphone or verify physical audio playback.

[CI](../.github/workflows/ci.yml) installs the packed tarball into an isolated
consumer and exercises both public entry points on Node 22, 24 and 26. The
Node 24 job also runs `node scripts/browser-smoke.mjs <consumer-directory>`.
Pass one non-blank directory path. Use `--help` for usage without copying fixtures.
It bundles the installed package with Vite and checks Int16 and Float32
roundtrips, packet metadata and initialization without external WASM requests
or cross-origin isolation.
