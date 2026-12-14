import { ItemCarrinho } from '../models/produto';
import {
  DadosCliente,
  FormaEntrega,
  FormaPagamento,
  TAXA_ENTREGA,
  calcularSubtotal,
} from './pedido';
import { descreverEscolhas, precoDoItem } from './personalizacao';

export type StatusPedido = 'recebido' | 'preparo' | 'saiu' | 'entregue' | 'cancelado';

/** A ordem normal de um pedido. "cancelado" fica de fora porque pode acontecer a qualquer hora. */
export const FLUXO: StatusPedido[] = ['recebido', 'preparo', 'saiu', 'entregue'];

/** Um item do jeito que fica guardado no banco: só texto e número, sem depender do cardápio. */
export interface ItemRegistrado {
  nome: string;
  quantidade: number;
  /** Ex: "Mal passado · + Bacon extra". Vazio se for o padrão. */
  detalhes: string;
  /** Preço da linha toda (unidade × quantidade). */
  preco: number;
}

/** O que a página de acompanhamento recebe do banco. */
export interface PedidoAcompanhado {
  id: string;
  codigo: number;
  criado_em: string;
  status: StatusPedido;
  historico: Partial<Record<StatusPedido, string>>;
  nome: string;
  entrega: FormaEntrega;
  pagamento: FormaPagamento;
  itens: ItemRegistrado[];
  subtotal: number;
  taxa: number;
  total: number;
}

/** O que a cozinha vê: tudo, inclusive o endereço. */
export interface PedidoCozinha extends PedidoAcompanhado {
  endereco: string;
  numero: string;
  bairro: string;
  troco: string;
  observacao: string;
}

/** Monta o que vai para o banco a partir do carrinho e do formulário. */
export function paraRegistro(itens: ItemCarrinho[], cliente: DadosCliente) {
  const entrega = cliente.entrega === 'entrega';
  const subtotal = calcularSubtotal(itens);
  return {
    nome: cliente.nome.trim(),
    entrega: cliente.entrega,
    endereco: entrega ? cliente.endereco.trim() : '',
    numero: entrega ? cliente.numero.trim() : '',
    bairro: entrega ? cliente.bairro.trim() : '',
    pagamento: cliente.pagamento,
    troco: cliente.pagamento === 'dinheiro' ? cliente.troco.trim() : '',
    observacao: cliente.observacao.trim(),
    itens: itens.map<ItemRegistrado>((item) => ({
      nome: item.produto.nome,
      quantidade: item.quantidade,
      detalhes: descreverEscolhas(item.escolhas),
      preco: precoDoItem(item),
    })),
    subtotal,
    taxa: entrega ? TAXA_ENTREGA : 0,
  };
}

/** 42 → "#0042". */
export function formatarCodigo(codigo: number): string {
  return `#${String(codigo).padStart(4, '0')}`;
}

/** Nome de cada passo. Muda um pouco quando a pessoa vai buscar no balcão. */
export function nomeDoStatus(status: StatusPedido, entrega: FormaEntrega): string {
  const retirada = entrega === 'retirada';
  switch (status) {
    case 'recebido':
      return 'Pedido recebido';
    case 'preparo':
      return 'Em preparo';
    case 'saiu':
      return retirada ? 'Pronto para retirar' : 'Saiu para entrega';
    case 'entregue':
      return retirada ? 'Retirado' : 'Entregue';
    case 'cancelado':
      return 'Cancelado';
  }
}

/** Frase curta que explica o passo atual para o cliente. */
export function fraseDoStatus(status: StatusPedido, entrega: FormaEntrega): string {
  const retirada = entrega === 'retirada';
  switch (status) {
    case 'recebido':
      return 'A cozinha já recebeu seu pedido e vai começar em instantes.';
    case 'preparo':
      return 'Seu burger está na brasa agora.';
    case 'saiu':
      return retirada
        ? 'Tudo pronto! Pode vir buscar no balcão.'
        : 'O entregador já está a caminho.';
    case 'entregue':
      return 'Bom apetite! Obrigado por pedir na Brasa Nobre.';
    case 'cancelado':
      return 'Este pedido foi cancelado. Fale com a gente no WhatsApp se tiver dúvida.';
  }
}

/** O próximo passo que a cozinha pode marcar, ou null se o pedido já terminou. */
export function proximoStatus(status: StatusPedido): StatusPedido | null {
  const posicao = FLUXO.indexOf(status);
  return posicao >= 0 && posicao < FLUXO.length - 1 ? FLUXO[posicao + 1] : null;
}

/** Texto do botão da cozinha para avançar o pedido. */
export function acaoDaCozinha(status: StatusPedido, entrega: FormaEntrega): string | null {
  switch (proximoStatus(status)) {
    case 'preparo':
      return 'Começar preparo';
    case 'saiu':
      return entrega === 'retirada' ? 'Avisar que está pronto' : 'Saiu para entrega';
    case 'entregue':
      return entrega === 'retirada' ? 'Cliente retirou' : 'Marcar como entregue';
    default:
      return null;
  }
}

export interface PassoLinhaDoTempo {
  status: StatusPedido;
  nome: string;
  /** "feito", "atual" ou "falta". */
  estado: 'feito' | 'atual' | 'falta';
  /** Ex: "20:14", ou vazio se ainda não aconteceu. */
  hora: string;
}

/** Os 4 passos do pedido, marcando o que já foi feito, o atual e o que falta. */
export function linhaDoTempo(pedido: PedidoAcompanhado): PassoLinhaDoTempo[] {
  const atual = FLUXO.indexOf(pedido.status);
  return FLUXO.map((status, i) => {
    const quando = pedido.historico[status];
    return {
      status,
      nome: nomeDoStatus(status, pedido.entrega),
      estado:
        atual < 0
          ? 'falta'
          : i < atual || (i === atual && status === 'entregue')
            ? 'feito'
            : i === atual
              ? 'atual'
              : 'falta',
      hora: quando ? formatarHora(quando) : '',
    };
  });
}

/** "2026-12-15T23:14:00Z" → "20:14" (horário de Brasília). */
export function formatarHora(iso: string): string {
  return new Date(iso).toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'America/Sao_Paulo',
  });
}

/** Pedido já terminou (entregue ou cancelado): não precisa mais ficar ouvindo mudanças. */
export function pedidoTerminou(status: StatusPedido): boolean {
  return status === 'entregue' || status === 'cancelado';
}

// ---------- Lembrar o último pedido no aparelho, para achar o link de novo ----------

const CHAVE_ACOMPANHAR = 'brasa-nobre:acompanhar';
/** Depois de 12 horas o atalho some: já é outro dia de pedidos. */
const VALIDADE_MS = 12 * 60 * 60 * 1000;

export interface PedidoLembrado {
  id: string;
  codigo: number;
  criadoEm: number;
}

export function lembrarPedido(pedido: PedidoLembrado): void {
  try {
    localStorage.setItem(CHAVE_ACOMPANHAR, JSON.stringify(pedido));
  } catch {
    // Sem localStorage: só não aparece o atalho.
  }
}

export function pedidoLembrado(agora = Date.now()): PedidoLembrado | null {
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE_ACOMPANHAR) ?? 'null');
    if (!salvo || typeof salvo.id !== 'string' || typeof salvo.codigo !== 'number') return null;
    if (!(agora - salvo.criadoEm < VALIDADE_MS)) return null;
    return { id: salvo.id, codigo: salvo.codigo, criadoEm: salvo.criadoEm };
  } catch {
    return null;
  }
}

export function esquecerPedido(): void {
  try {
    localStorage.removeItem(CHAVE_ACOMPANHAR);
  } catch {
    // nada a fazer
  }
}
