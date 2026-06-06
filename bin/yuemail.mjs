#!/usr/bin/env node
import { fileURLToPath } from "node:url";
import * as path from "node:path";
import { promises as fs } from "node:fs";
import * as readline from "node:readline";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");

const HOST = "127.0.0.1";
const PORT = Number(process.env.YUEMAIL_PORT || 5180);
const VERSION = "0.4.0";

function help() {
  process.stdout.write(
    [
      "Yuemail " + VERSION,
      "",
      "Comandos:",
      "  yuemail                        Lanza el server y abre el navegador",
      "  yuemail start                  Lanza el server (sin abrir browser)",
      "  yuemail vault list             Lista los nombres de claves guardados",
      "  yuemail vault set <k> <v>      Guarda un valor en el vault",
      "  yuemail vault delete <k>       Borra una clave del vault",
      "  yuemail vault setup            Wizard interactivo (12 campos)",
      "  yuemail version                Muestra la version",
      "  yuemail help                   Muestra esta ayuda",
      "",
    ].join("\n"),
  );
}

async function loadServer() {
  const candidates = [
    path.join(ROOT, "server-dist", "app.js"),
    path.join(ROOT, "server-dist", "src", "app.js"),
    path.join(ROOT, "server", "app.ts"),
  ];
  for (const c of candidates) {
    try {
      await fs.access(c);
      const mod = await import(
        c.endsWith(".ts") ? await loadViaTsx(c) : "file://" + c
      );
      return mod;
    } catch {
      /* try next */
    }
  }
  throw new Error(
    "No encuentro el servidor compilado. Ejecuta `npm run build` antes de usar el bin.",
  );
}

async function loadViaTsx(file) {
  const reg = path.join(ROOT, "node_modules", "tsx", "dist", "esm", "index.mjs");
  try {
    await import(reg);
  } catch {
    throw new Error(
      "tsx no instalado. Ejecuta `npm install` y `npm run build` para usar yuemail.",
    );
  }
  return "file://" + file;
}

async function startServer({ openBrowser }) {
  const mod = await loadServer();
  const { bootstrap } = mod;
  const { app } = await bootstrap();
  await new Promise((resolve) => {
    app.listen(PORT, HOST, () => {
      process.stdout.write(
        `yuemail listo en http://${HOST}:${PORT} (Ctrl+C para salir)\n`,
      );
      resolve();
    });
  });
  if (openBrowser) {
    try {
      const open = (await import("open")).default;
      await open(`http://${HOST}:${PORT}`);
    } catch {
      process.stdout.write(`Abri tu navegador en http://${HOST}:${PORT}\n`);
    }
  }
}

async function vaultModule() {
  const candidates = [
    path.join(ROOT, "server-dist", "vault.js"),
    path.join(ROOT, "server-dist", "src", "vault.js"),
    path.join(ROOT, "server", "vault.ts"),
  ];
  for (const c of candidates) {
    try {
      await fs.access(c);
      if (c.endsWith(".ts")) {
        return await import(await loadViaTsx(c));
      }
      return await import("file://" + c);
    } catch {
      /* try next */
    }
  }
  throw new Error("No encuentro el modulo vault. Ejecuta `npm run build`.");
}

async function cmdVaultList() {
  const v = await vaultModule();
  const handle = await v.openVault();
  const keys = await v.vaultList(handle);
  if (keys.length === 0) {
    process.stdout.write("(vault vacio)\n");
    return;
  }
  for (const k of keys) process.stdout.write(k + "\n");
}

async function cmdVaultSet(name, value) {
  if (!name || value === undefined) {
    process.stderr.write("Uso: yuemail vault set <clave> <valor>\n");
    process.exit(2);
  }
  const v = await vaultModule();
  const handle = await v.openVault();
  await v.vaultSet(handle, name, value);
  process.stdout.write(`Guardado: ${name}\n`);
}

async function cmdVaultDelete(name) {
  if (!name) {
    process.stderr.write("Uso: yuemail vault delete <clave>\n");
    process.exit(2);
  }
  const v = await vaultModule();
  const handle = await v.openVault();
  const removed = await v.vaultDelete(handle, name);
  process.stdout.write(removed ? `Borrado: ${name}\n` : `Sin cambios: ${name} no estaba\n`);
}

async function cmdVaultSetup() {
  const v = await vaultModule();
  const handle = await v.openVault();
  const fields = [
    ["imap.host", "Host IMAP", "imap.gmail.com"],
    ["imap.port", "Puerto IMAP", "993"],
    ["imap.user", "Usuario IMAP", ""],
    ["imap.pass", "Password IMAP", ""],
    ["imap.secure", "IMAP usa TLS (true/false)", "true"],
    ["smtp.host", "Host SMTP", "smtp.gmail.com"],
    ["smtp.port", "Puerto SMTP", "465"],
    ["smtp.user", "Usuario SMTP", ""],
    ["smtp.pass", "Password SMTP", ""],
    ["smtp.secure", "SMTP usa TLS (true/false)", "true"],
    ["identity.from", "Direccion de salida (From)", ""],
    ["identity.name", "Nombre visible (From name)", ""],
  ];
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  const ask = (q) =>
    new Promise((resolve) => rl.question(q, (a) => resolve(a)));
  process.stdout.write("Wizard de configuracion (Enter deja el default):\n");
  for (const [key, label, def] of fields) {
    const prompt = def ? `${label} [${def}]: ` : `${label}: `;
    let answer = (await ask(prompt)).trim();
    if (!answer) answer = def;
    if (!answer) {
      process.stdout.write(`  (saltado ${key})\n`);
      continue;
    }
    await v.vaultSet(handle, key, answer);
    process.stdout.write(`  guardado ${key}\n`);
  }
  rl.close();
  process.stdout.write("Wizard finalizado.\n");
}

async function main() {
  const [, , cmd, ...rest] = process.argv;
  try {
    switch (cmd) {
      case undefined:
        await startServer({ openBrowser: true });
        return;
      case "start":
        await startServer({ openBrowser: false });
        return;
      case "version":
      case "--version":
      case "-v":
        process.stdout.write(VERSION + "\n");
        return;
      case "help":
      case "--help":
      case "-h":
        help();
        return;
      case "vault": {
        const sub = rest[0];
        if (sub === "list") return await cmdVaultList();
        if (sub === "set") return await cmdVaultSet(rest[1], rest[2]);
        if (sub === "delete") return await cmdVaultDelete(rest[1]);
        if (sub === "setup") return await cmdVaultSetup();
        process.stderr.write(`vault: subcomando desconocido: ${sub ?? "(ninguno)"}\n`);
        process.exit(2);
        return;
      }
      default:
        process.stderr.write(`Comando desconocido: ${cmd}\n`);
        help();
        process.exit(2);
    }
  } catch (err) {
    process.stderr.write(`error: ${err?.message ?? String(err)}\n`);
    process.exit(1);
  }
}

main();
