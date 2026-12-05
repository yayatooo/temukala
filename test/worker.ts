// Minimal Worker entry for Vitest only. The real entry (@tanstack/react-start/server-entry)
// is a package specifier the test pool cannot analyze. Tests exercise bindings and
// server modules directly, not this fetch handler.
export default {
  fetch: () => new Response('test worker', { status: 404 }),
} satisfies ExportedHandler<Env>
