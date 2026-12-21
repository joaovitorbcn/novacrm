export type StatusCliente = "ativo" | "prospecto" | "inativo";
export type Etapa =
  | "lead"
  | "contato"
  | "proposta"
  | "negociacao"
  | "ganho"
  | "perdido";

export const ETAPAS: Etapa[] = [
  "lead",
  "contato",
  "proposta",
  "negociacao",
  "ganho",
  "perdido",
];
export const ETAPAS_ABERTAS: Etapa[] = ["lead", "contato", "proposta", "negociacao"];

export const ROTULO_ETAPA: Record<Etapa, string> = {
  lead: "Lead",
  contato: "Contato",
  proposta: "Proposta",
  negociacao: "Negociação",
  ganho: "Ganho",
  perdido: "Perdido",
};

export const STATUS_CLIENTE: StatusCliente[] = ["ativo", "prospecto", "inativo"];
export const ROTULO_STATUS: Record<StatusCliente, string> = {
  ativo: "Ativo",
  prospecto: "Prospecto",
  inativo: "Inativo",
};

export type Cliente = {
  id: string;
  owner_id: string;
  nome: string;
  empresa: string | null;
  email: string | null;
  telefone: string | null;
  cidade: string | null;
  uf: string | null;
  status: StatusCliente;
  criado_em: string;
};

export type Negocio = {
  id: string;
  owner_id: string;
  cliente_id: string;
  titulo: string;
  valor: number;
  etapa: Etapa;
  previsao_fechamento: string | null;
  fechado_em: string | null;
  criado_em: string;
  atualizado_em: string;
};

/** Resultado de `select('*, clientes(nome)')` em negocios. */
export type NegocioComCliente = Negocio & { clientes: { nome: string } | null };

export type Resultado =
  | { ok: true }
  | { ok: false; erro: string; campos?: Record<string, string> };
