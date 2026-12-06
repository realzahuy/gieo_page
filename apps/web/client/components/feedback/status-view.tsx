/**
 * Minimal full-screen state for 404 and errors: status code centered with a short message.
 * Fixed overlay so it reads the same whether or not a layout shell (header/footer) is around it.
 */
export function StatusView({ code, message }: { code: string; message: string }) {
  return (
    <main
      id="main-content"
      className="bg-canvas text-ink fixed inset-0 z-[100] grid place-items-center p-6 text-center"
    >
      <div className="grid gap-2">
        <h1 className="text-[clamp(3rem,2rem+4vw,6rem)] leading-none font-bold tabular-nums">
          {code}
        </h1>
        <p className="text-ink-soft">{message}</p>
      </div>
    </main>
  );
}
