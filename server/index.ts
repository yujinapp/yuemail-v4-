import { bootstrap } from "./app.js";

const PORT = Number(process.env["YUEMAIL_PORT"] ?? 5180);
const HOST = "127.0.0.1";

async function main(): Promise<void> {
  const { app } = await bootstrap();
  app.listen(PORT, HOST, () => {
    process.stdout.write(`yuemail server listening on http://${HOST}:${PORT}\n`);
  });
}

main().catch((err: unknown) => {
  process.stderr.write(`yuemail server failed: ${String(err)}\n`);
  process.exit(1);
});
