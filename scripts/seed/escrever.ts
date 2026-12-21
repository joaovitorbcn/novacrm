import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gerarDadosSeed, paraSQL } from "./gerar";

const email = process.argv[2];
if (!email || !email.includes("@")) {
  console.error("Uso: npm run seed:gerar -- <e-mail do usuário>");
  process.exit(1);
}

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const destino = resolve(raiz, "supabase", "seed.local.sql");
mkdirSync(dirname(destino), { recursive: true });
writeFileSync(destino, paraSQL(gerarDadosSeed(42), email), "utf8");
console.log(`Seed gravado em ${destino}`);
