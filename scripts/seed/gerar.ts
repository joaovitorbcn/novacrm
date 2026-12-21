import type { Etapa, StatusCliente } from "../../src/lib/tipos";

export type ClienteSeed = {
  ref: number;
  nome: string;
  empresa: string;
  email: string;
  telefone: string;
  cidade: string;
  uf: string;
  status: StatusCliente;
  diasAtras: number;
};

export type NegocioSeed = {
  clienteRef: number;
  titulo: string;
  valor: number;
  etapa: Etapa;
  diasAtrasCriado: number;
  diasAtrasFechado: number | null;
  diasAtePrevisao: number | null;
};

export type DadosSeed = { clientes: ClienteSeed[]; negocios: NegocioSeed[] };

const TOTAL_CLIENTES = 100;
const TOTAL_NEGOCIOS = 150;
const MAX_DIAS = 365;

const NOMES = [
  "Ana", "Bruno", "Carla", "Daniel", "Eduarda", "Felipe", "Gabriela", "Henrique",
  "Isabela", "João", "Karina", "Lucas", "Mariana", "Nicolas", "Olívia", "Paulo",
  "Rafaela", "Samuel", "Tatiana", "Vinícius",
];
const SOBRENOMES = [
  "Silva", "Souza", "Oliveira", "Santos", "Pereira", "Costa", "Rodrigues", "Almeida",
  "Nascimento", "Lima", "Araújo", "Fernandes", "Carvalho", "Gomes", "Martins",
  "Rocha", "Ribeiro", "Barbosa", "Moreira", "Cardoso",
];
const EMPRESAS = [
  "Alfa Tecnologia", "Beta Sistemas", "Horizonte Consultoria", "Vértice Logística",
  "Aurora Alimentos", "Delta Engenharia", "Nova Era Educação", "Pioneira Saúde",
  "Mercado Central", "Brasil Digital", "Sol Nascente Turismo", "Ponte Financeira",
  "Raiz Agro", "Estrela Marketing", "Terra Forte Construções", "Onda Telecom",
];
const TITULOS = [
  "Plano anual", "Licenças de software", "Consultoria estratégica", "Implantação de CRM",
  "Contrato de suporte", "Projeto de integração", "Treinamento da equipe",
  "Renovação de contrato", "Expansão de filiais", "Migração para nuvem",
  "Campanha de marketing", "Auditoria de processos",
];
const CIDADES: [string, string][] = [
  ["São Paulo", "SP"], ["Rio de Janeiro", "RJ"], ["Belo Horizonte", "MG"],
  ["Curitiba", "PR"], ["Porto Alegre", "RS"], ["Salvador", "BA"], ["Recife", "PE"],
  ["Fortaleza", "CE"], ["Brasília", "DF"], ["Goiânia", "GO"], ["Manaus", "AM"],
  ["Florianópolis", "SC"], ["Vitória", "ES"], ["Campinas", "SP"], ["Belém", "PA"],
];
const ETAPAS_ABERTAS_SEED: Etapa[] = ["lead", "contato", "proposta", "negociacao"];

/** RNG determinístico (mulberry32). */
function criarRng(semente: number) {
  let a = semente >>> 0;
  const proximo = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    proximo,
    /** inteiro em [min, max] */
    int: (min: number, max: number) => min + Math.floor(proximo() * (max - min + 1)),
    item: <T>(lista: readonly T[]): T => lista[Math.floor(proximo() * lista.length)],
  };
}

function semAcento(texto: string): string {
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export function gerarDadosSeed(semente: number): DadosSeed {
  const rng = criarRng(semente);

  // Status: proporção fixa (60 ativos, 25 prospectos, 15 inativos), embaralhada.
  const status: StatusCliente[] = [
    ...Array<StatusCliente>(60).fill("ativo"),
    ...Array<StatusCliente>(25).fill("prospecto"),
    ...Array<StatusCliente>(15).fill("inativo"),
  ];
  for (let i = status.length - 1; i > 0; i--) {
    const j = rng.int(0, i);
    [status[i], status[j]] = [status[j], status[i]];
  }

  // Negócios: os primeiros garantem cobertura (1 ganho por bloco de 30 dias,
  // 1 perdido recente, 1 em cada etapa aberta); o resto é sorteado.
  const negocios: NegocioSeed[] = [];
  const novoNegocio = (
    etapa: Etapa,
    diasAtrasCriado: number,
    diasAtrasFechado: number | null,
    valor: number,
  ): NegocioSeed => ({
    clienteRef: rng.int(0, TOTAL_CLIENTES - 1),
    titulo: rng.item(TITULOS),
    valor,
    etapa,
    diasAtrasCriado,
    diasAtrasFechado,
    diasAtePrevisao:
      diasAtrasFechado === null && rng.proximo() < 0.85 ? rng.int(-15, 75) : null,
  });
  const valorAleatorio = (min = 2000, max = 60000) => rng.int(min / 50, max / 50) * 50;

  for (let bloco = 0; bloco < 12; bloco++) {
    const fechado = Math.min(bloco * 30 + rng.int(0, 29), MAX_DIAS - 6);
    const criado = Math.min(fechado + rng.int(5, 60), MAX_DIAS);
    // Valores maiores nos blocos recentes: tendência de crescimento.
    const teto = 20000 + (12 - bloco) * 3000;
    negocios.push(novoNegocio("ganho", criado, fechado, valorAleatorio(2000, teto)));
  }
  negocios.push(novoNegocio("perdido", 60, rng.int(5, 30), valorAleatorio()));
  for (const etapa of ETAPAS_ABERTAS_SEED) {
    negocios.push(novoNegocio(etapa, rng.int(1, 60), null, valorAleatorio()));
  }

  while (negocios.length < TOTAL_NEGOCIOS) {
    // Peso maior nos meses recentes: u^1.7 concentra perto de 0.
    const criado = Math.max(1, Math.round(MAX_DIAS * Math.pow(rng.proximo(), 1.7)));
    const sorteio = rng.proximo();
    const etapa: Etapa =
      sorteio < 0.3 ? "ganho" : sorteio < 0.45 ? "perdido" : rng.item(ETAPAS_ABERTAS_SEED);
    const fechado = etapa === "ganho" || etapa === "perdido" ? rng.int(0, criado) : null;
    negocios.push(novoNegocio(etapa, criado, fechado, valorAleatorio()));
  }

  // Cliente nasce antes do seu negócio mais antigo.
  const clientes: ClienteSeed[] = [];
  for (let ref = 0; ref < TOTAL_CLIENTES; ref++) {
    const nome = rng.item(NOMES);
    const sobrenome = rng.item(SOBRENOMES);
    const empresa = rng.item(EMPRESAS);
    const [cidade, uf] = rng.item(CIDADES);
    const maisAntigo = Math.max(
      0,
      ...negocios.filter((n) => n.clienteRef === ref).map((n) => n.diasAtrasCriado),
    );
    clientes.push({
      ref,
      nome: `${nome} ${sobrenome}`,
      empresa,
      email: `${semAcento(nome)}.${semAcento(sobrenome)}${ref}@${semAcento(empresa).replace(/\s+/g, "")}.exemplo.com.br`,
      telefone: `(${rng.int(11, 99)}) 9${rng.int(1000, 9999)}-${rng.int(1000, 9999)}`,
      cidade,
      uf,
      status: status[ref],
      diasAtras: Math.max(maisAntigo, rng.int(0, 200)) + rng.int(0, 30),
    });
  }

  return { clientes, negocios };
}

const lit = (texto: string) => `'${texto.replace(/'/g, "''")}'`;
const dias = (n: number) => `now() - interval '${n} days'`;

export function paraSQL(dados: DadosSeed, emailDono: string): string {
  if (emailDono.includes("$")) throw new Error("E-mail inválido para o seed.");
  const email = lit(emailDono.trim());

  const linhasClientes = dados.clientes.map(
    (c) =>
      `    (v_ids[${c.ref + 1}], v_dono, ${lit(c.nome)}, ${lit(c.empresa)}, ${lit(c.email)}, ${lit(c.telefone)}, ${lit(c.cidade)}, ${lit(c.uf)}, ${lit(c.status)}, ${dias(c.diasAtras)})`,
  );
  const linhasNegocios = dados.negocios.map((n) => {
    const criado = dias(n.diasAtrasCriado);
    const fechado = n.diasAtrasFechado === null ? "null" : dias(n.diasAtrasFechado);
    const previsao =
      n.diasAtePrevisao === null ? "null" : `current_date + ${n.diasAtePrevisao}`;
    const atualizado = n.diasAtrasFechado === null ? criado : fechado;
    return `    (v_dono, v_ids[${n.clienteRef + 1}], ${lit(n.titulo)}, ${n.valor.toFixed(2)}, ${lit(n.etapa)}, ${previsao}, ${fechado}, ${criado}, ${atualizado})`;
  });

  return `-- Dados fictícios do NovaCRM (gerado por scripts/seed/escrever.ts). Reexecutável.
do $$
declare
  v_dono uuid;
  v_ids uuid[] := array(select gen_random_uuid() from generate_series(1, ${dados.clientes.length}));
begin
  select id into v_dono from auth.users where lower(email) = lower(${email});
  if v_dono is null then
    raise exception 'Usuário não encontrado: %', ${email};
  end if;

  -- a cascata apaga os negócios do dono
  delete from public.clientes where owner_id = v_dono;

  insert into public.clientes (id, owner_id, nome, empresa, email, telefone, cidade, uf, status, criado_em) values
${linhasClientes.join(",\n")};

  insert into public.negocios (owner_id, cliente_id, titulo, valor, etapa, previsao_fechamento, fechado_em, criado_em, atualizado_em) values
${linhasNegocios.join(",\n")};
end $$;
`;
}
