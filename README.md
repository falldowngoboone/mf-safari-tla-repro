# Module Federation + Vite: Safari TLA Race Condition

Minimal reproduction of a Safari bug where code-split chunks that import from Module Federation's `__loadShare__` modules fail with `ReferenceError: Cannot access variable before initialization`.

## The Bug

When a remote exposes multiple modules that share a common dependency (e.g., a service file), Vite/Rollup code-splits that dependency into its own chunk. The Module Federation plugin transforms shared dependency imports in that chunk into top-level await (TLA) calls via `loadShare()`:

```javascript
// Generated loadShare chunk (has TLA)
var n = await initPromise.then(e => e.loadShare('lodash-es', {...}));
var { merge } = n;
export { merge as _ };
```

```javascript
// Code-split service chunk (imports from loadShare TLA chunk)
import { _ as merge } from "./remote__loadShare__lodash-es.js";
var result = merge({__service: 'my_service'}, endpoints);
export { result };
```

Per the ES module spec, a module that imports from a TLA module must wait for the TLA to complete before evaluating. **Safari does not reliably enforce this.** The service chunk evaluates before the loadShare TLA resolves, so `merge` is `undefined`.

### Error

```
ReferenceError: Cannot access 'o' before initialization.
```

### Affected

- **Safari only** — Chrome and Firefox handle TLA propagation correctly
- **Production builds only** — the `loadShare` TLA pattern is only generated in production bundles
- **Race condition** — the smaller the chunk, the more likely it fails (downloads and evaluates before TLA resolves)

## Reproduction

```bash
npm install
npm run build
npm run preview
```

Open http://localhost:3000 in **Safari**. You should see:

```
✅ moduleA: {...}
❌ moduleB: ReferenceError: Cannot access 'o' before initialization.
❌ moduleC: ReferenceError: Cannot access 'o' before initialization.
❌ moduleD: ReferenceError: Cannot access 'o' before initialization.
❌ moduleE: ReferenceError: Cannot access 'o' before initialization.
❌ moduleF: ReferenceError: Cannot access 'o' before initialization.
```

Open the same URL in **Chrome** — all modules load successfully.

## Structure

```
packages/
├── host/          — MF host, loads remote modules via loadRemote()
└── remote/        — MF remote, exposes 6 modules that share a service file
    └── src/
        ├── service.ts     — tiny shared service (imports lodash-es + change-case)
        ├── moduleA.ts     — exposed module (imports service)
        ├── moduleB.ts     — exposed module (imports service)
        └── ...            — moduleC through moduleF (same pattern)
```

The key is that `service.ts` is imported by all 6 exposed modules, so Rollup code-splits it into its own chunk. That chunk imports from `__loadShare__` TLA modules for both `lodash-es` and `change-case` (shared singletons).

## Versions

- `@module-federation/vite`: 1.14.0
- `@module-federation/enhanced`: 2.3.0
- `vite`: 6.x
- Safari: 18.x (macOS Sequoia)

## Root Cause Analysis

In production builds, the `@module-federation/vite` plugin:

1. Transforms shared dependency imports into `loadShare()` calls wrapped in top-level await
2. Uses Rollup's `manualChunks` to isolate these loadShare modules into separate chunks
3. Relies on ES module TLA propagation to ensure importers wait for the `await` to complete

Safari's ES module implementation has a bug where TLA propagation doesn't work reliably — importers of a TLA module can begin evaluating before the TLA completes, seeing `undefined` / uninitialized bindings instead of the resolved values.

This is a timing-dependent race condition. Smaller chunks are more likely to fail because they download and parse faster, reaching the import evaluation before the TLA resolves. In real-world applications with many shared dependencies and modules loading in parallel (`Promise.allSettled`), this manifests as intermittent module loading failures.

## Workarounds

- **Lazy-load affected components** with `React.lazy()` / dynamic `import()` to defer chunk evaluation to navigation time, when the shared scope is stable
- **Reduce shared dependency count** to minimize the number of loadShare TLA chunks
- These are band-aids — the fix should be in the plugin's production build output
