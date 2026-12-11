// The translate worker is typed against @cloudflare/workers-types (see translate/tsconfig.json), which
// the app tsconfig does not load (it would clash with the DOM lib). The worker test only imports that
// file, so declare the three global names it needs loosely, for the app typecheck only.
interface Ai { run: (...args: any[]) => Promise<unknown> }
interface KVNamespace {
  get: (key: string) => Promise<string | null>
  put: (key: string, value: string) => Promise<void>
}
interface ExportedHandler<E = unknown> {
  fetch?: (request: Request, env: E) => Response | Promise<Response>
}
