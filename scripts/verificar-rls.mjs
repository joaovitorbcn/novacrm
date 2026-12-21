// Confere que, SEM login, a chave pública do Supabase não enxerga nenhum dado.
// Uso: node scripts/verificar-rls.mjs   (lê .env.local)
import { existsSync } from "node:fs";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const chave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if (!url || !chave) {
  console.error("Faltam NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY no .env.local");
  process.exit(1);
}

const headers = { apikey: chave };
// Chaves "anon" antigas são JWT; as novas "publishable" (sb_publishable_…) não podem ir no Bearer.
if (chave.startsWith("eyJ")) headers.Authorization = `Bearer ${chave}`;

let falhou = false;
for (const tabela of ["clientes", "negocios"]) {
  const resp = await fetch(`${url}/rest/v1/${tabela}?select=id`, { headers });
  const texto = await resp.text();
  let corpo;
  try {
    corpo = JSON.parse(texto);
  } catch {
    corpo = texto;
  }

  const vazio = resp.status === 200 && Array.isArray(corpo) && corpo.length === 0;
  const negado =
    (resp.status === 401 || resp.status === 403) && corpo && corpo.code === "42501";

  if (vazio || negado) {
    console.log(`  ${tabela}: ok (${vazio ? "0 linhas" : "acesso negado"})`);
  } else {
    falhou = true;
    console.error(`  ${tabela}: FALHOU — status ${resp.status}:`, texto.slice(0, 300));
  }
}

if (falhou) {
  console.error("RLS: problema encontrado (dados visíveis sem login, ou chave/URL inválida).");
  process.exit(1);
}
console.log("RLS ok: nenhum dado visível sem login");
