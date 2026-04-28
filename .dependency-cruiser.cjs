/**
 * dependency-cruiser config — encodes ARCHITECTURE.md §2 (import-direction matrix)
 * as forbidden rules. Every ✗ cell becomes one named rule below.
 *
 * Module path conventions (target layout under M01–M02):
 *   packages/shared          → shared
 *   packages/engine          → engine
 *   packages/worker          → worker
 *   packages/client/events   → events
 *   packages/client/store    → store
 *   packages/client/assets   → assets
 *   packages/client/audio    → audio
 *   packages/client/pixi     → pixi
 *   packages/client/ui       → ui
 *   packages/client/net      → net
 *   packages/client/app      → app
 *
 * Tests inherit module rules (ARCHITECTURE.md §6) — they live next to the
 * module they test, so the same path patterns apply.
 *
 * Footnote `*` (engine types-only outside worker/app): store/pixi/ui/net may
 * import engine *types* but not runtime values. We encode this as a forbidden
 * rule scoped to non-type imports; `import type` bypasses it.
 *
 * Footnote `†` (pixi reads store via getState/subscribe only) is a runtime
 * discipline that depcheck cannot enforce statically — covered by code review.
 */

const M = {
  shared: '^packages/shared(/|$)',
  engine: '^packages/engine(/|$)',
  worker: '^packages/worker(/|$)',
  events: '^packages/client/events(/|$)',
  store: '^packages/client/store(/|$)',
  assets: '^packages/client/assets(/|$)',
  audio: '^packages/client/audio(/|$)',
  pixi: '^packages/client/pixi(/|$)',
  ui: '^packages/client/ui(/|$)',
  net: '^packages/client/net(/|$)',
  app: '^packages/client/app(/|$)',
};

/** Helper: build a "row may not import column" forbidden rule. */
const forbid = (from, to, comment) => ({
  name: `no-${from}-to-${to}`,
  comment,
  severity: 'error',
  from: { path: M[from] },
  to: { path: M[to] },
});

/** Helper: forbid value imports only, allowing `import type`. */
const forbidValue = (from, to, comment) => ({
  name: `no-${from}-to-${to}-value`,
  comment: `${comment} (types-only allowed via \`import type\`)`,
  severity: 'error',
  from: { path: M[from] },
  to: {
    path: M[to],
    dependencyTypesNot: ['type-only'],
  },
});

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    // Row: shared — depends on nothing project-internal.
    forbid('shared', 'engine', 'shared imports nothing project-internal'),
    forbid('shared', 'events', 'shared imports nothing project-internal'),
    forbid('shared', 'store', 'shared imports nothing project-internal'),
    forbid('shared', 'assets', 'shared imports nothing project-internal'),
    forbid('shared', 'audio', 'shared imports nothing project-internal'),
    forbid('shared', 'pixi', 'shared imports nothing project-internal'),
    forbid('shared', 'ui', 'shared imports nothing project-internal'),
    forbid('shared', 'net', 'shared imports nothing project-internal'),
    forbid('shared', 'app', 'shared imports nothing project-internal'),
    forbid('shared', 'worker', 'shared imports nothing project-internal'),

    // Row: engine — pure, may only import shared.
    forbid('engine', 'events', 'engine is pure — only shared'),
    forbid('engine', 'store', 'engine is pure — only shared'),
    forbid('engine', 'assets', 'engine is pure — only shared'),
    forbid('engine', 'audio', 'engine is pure — only shared'),
    forbid('engine', 'pixi', 'engine is pure — only shared'),
    forbid('engine', 'ui', 'engine is pure — only shared'),
    forbid('engine', 'net', 'engine is pure — only shared'),
    forbid('engine', 'app', 'engine is pure — only shared'),
    forbid('engine', 'worker', 'engine is pure — only shared'),

    // Row: events — registry imports nothing project-internal.
    forbid('events', 'shared', 'events imports nothing project-internal'),
    forbid('events', 'engine', 'events imports nothing project-internal'),
    forbid('events', 'store', 'events imports nothing project-internal'),
    forbid('events', 'assets', 'events imports nothing project-internal'),
    forbid('events', 'audio', 'events imports nothing project-internal'),
    forbid('events', 'pixi', 'events imports nothing project-internal'),
    forbid('events', 'ui', 'events imports nothing project-internal'),
    forbid('events', 'net', 'events imports nothing project-internal'),
    forbid('events', 'app', 'events imports nothing project-internal'),
    forbid('events', 'worker', 'events imports nothing project-internal'),

    // Row: store — wraps engine.reduce; allowed: shared, engine (type*), events.
    forbidValue('store', 'engine', 'store imports engine types only'),
    forbid('store', 'assets', 'store does not depend on assets'),
    forbid('store', 'audio', 'store does not depend on audio'),
    forbid('store', 'pixi', 'store does not depend on pixi'),
    forbid('store', 'ui', 'store does not depend on ui'),
    forbid('store', 'net', 'store does not depend on net'),
    forbid('store', 'app', 'store does not depend on app'),
    forbid('store', 'worker', 'store does not depend on worker'),

    // Row: assets — manifest imports nothing project-internal.
    forbid('assets', 'shared', 'assets imports nothing project-internal'),
    forbid('assets', 'engine', 'assets imports nothing project-internal'),
    forbid('assets', 'events', 'assets imports nothing project-internal'),
    forbid('assets', 'store', 'assets imports nothing project-internal'),
    forbid('assets', 'audio', 'assets imports nothing project-internal'),
    forbid('assets', 'pixi', 'assets imports nothing project-internal'),
    forbid('assets', 'ui', 'assets imports nothing project-internal'),
    forbid('assets', 'net', 'assets imports nothing project-internal'),
    forbid('assets', 'app', 'assets imports nothing project-internal'),
    forbid('assets', 'worker', 'assets imports nothing project-internal'),

    // Row: audio — listens on event bus only.
    forbid('audio', 'shared', 'audio listens on events only'),
    forbid('audio', 'engine', 'audio listens on events only'),
    forbid('audio', 'store', 'audio listens on events only'),
    forbid('audio', 'assets', 'audio listens on events only'),
    forbid('audio', 'pixi', 'audio listens on events only'),
    forbid('audio', 'ui', 'audio listens on events only'),
    forbid('audio', 'net', 'audio listens on events only'),
    forbid('audio', 'app', 'audio listens on events only'),
    forbid('audio', 'worker', 'audio listens on events only'),

    // Row: pixi — vanilla canvas; allowed: shared, engine (type*), events, store†, assets.
    forbidValue('pixi', 'engine', 'pixi imports engine types only'),
    forbid('pixi', 'audio', 'pixi does not call audio directly — events only'),
    forbid('pixi', 'ui', 'pixi does not import ui (React)'),
    forbid('pixi', 'net', 'pixi does not import net'),
    forbid('pixi', 'app', 'pixi does not import app shell'),
    forbid('pixi', 'worker', 'pixi does not import worker'),

    // Row: ui — React; allowed: shared, engine (type*), events, store.
    forbidValue('ui', 'engine', 'ui imports engine types only'),
    forbid('ui', 'assets', 'ui does not import assets'),
    forbid('ui', 'audio', 'ui does not call audio directly — events only'),
    forbid('ui', 'pixi', 'ui does not import pixi'),
    forbid('ui', 'net', 'ui does not import net directly'),
    forbid('ui', 'app', 'ui does not import app shell'),
    forbid('ui', 'worker', 'ui does not import worker'),

    // Row: net — wire transport; allowed: shared, engine (type*), events, store.
    forbidValue('net', 'engine', 'net imports engine types only'),
    forbid('net', 'assets', 'net does not import assets'),
    forbid('net', 'audio', 'net does not import audio'),
    forbid('net', 'pixi', 'net does not import pixi'),
    forbid('net', 'ui', 'net does not import ui'),
    forbid('net', 'app', 'net does not import app shell'),
    forbid('net', 'worker', 'net does not import worker'),

    // Row: app — shell mounts everything in client/ but not worker.
    forbid('app', 'worker', 'app (browser) does not import worker (Cloudflare)'),

    // Row: worker — server authority; allowed: shared, engine.
    forbid('worker', 'events', 'worker is server-side — no client modules'),
    forbid('worker', 'store', 'worker is server-side — no client modules'),
    forbid('worker', 'assets', 'worker is server-side — no client modules'),
    forbid('worker', 'audio', 'worker is server-side — no client modules'),
    forbid('worker', 'pixi', 'worker is server-side — no client modules'),
    forbid('worker', 'ui', 'worker is server-side — no client modules'),
    forbid('worker', 'net', 'worker is server-side — no client modules'),
    forbid('worker', 'app', 'worker is server-side — no client modules'),

    // Generic hygiene — keep the deny-list strict by default.
    {
      name: 'no-circular',
      severity: 'error',
      comment: 'Circular dependencies indicate a layering violation.',
      from: {},
      to: { circular: true },
    },
    {
      name: 'no-orphans',
      severity: 'warn',
      comment: 'Orphan modules are usually dead code.',
      from: {
        orphan: true,
        pathNot: [
          '(^|/)\\.[^/]+\\.(js|cjs|mjs|ts|json)$',
          '\\.d\\.ts$',
          '(^|/)tsconfig\\.json$',
          '(^|/)(babel|webpack)\\.config\\.(js|cjs|mjs|ts|json)$',
        ],
      },
      to: {},
    },
    {
      name: 'no-unresolvable',
      severity: 'error',
      comment: 'Imports that cannot be resolved are bugs.',
      from: {},
      to: { couldNotResolve: true },
    },
  ],

  options: {
    doNotFollow: {
      path: ['node_modules'],
    },
    tsPreCompilationDeps: true,
    tsConfig: {
      fileName: 'tsconfig.base.json',
    },
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'require', 'node', 'default'],
      mainFields: ['module', 'main', 'types', 'typings'],
    },
    reporterOptions: {
      text: {
        highlightFocused: true,
      },
    },
  },
};
