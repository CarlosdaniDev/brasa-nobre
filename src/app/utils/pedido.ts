import { ItemCarrinho } from '../models/produto';
import { descreverEscolhas, precoDoItem } from './personalizacao';

export const WHATSAPP_NUMERO = '5531995312787';
export const TAXA_ENTREGA = 7;

export type FormaEntrega = 'entrega' | 'retirada';
export type FormaPagamento = 'pix' | 'cartao' | 'dinheiro';

export interface DadosCliente {
  nome: string;
  entrega: FormaEntrega;
  endereco: string;
  numero: string;
  bairro: string;
  pagamento: FormaPagamento;
  troco: string;
  observacao: string;
}

const NOMES_PAGAMENTO: Record<FormaPagamento, string> = {
  pix: 'Pix',
  cartao: 'Cartão na entrega',
  dinheiro: 'Dinheiro',
};

export function formatarPreco(valor: number): string {
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }).replace(/ /g, ' ');
}

export function calcularSubtotal(itens: ItemCarrinho[]): number {
  return itens.reduce((soma, item) => soma + precoDoItem(item), 0);
}

/** Número do pedido e link da página de acompanhamento, quando o pedido foi salvo no banco. */
export interface Acompanhamento {
  codigo: string;
  link: string;
}

export function montarMensagem(
  itens: ItemCarrinho[],
  cliente: DadosCliente,
  acompanhamento?: Acompanhamento,
): string {
  const subtotal = calcularSubtotal(itens);
  const taxa = cliente.entrega === 'entrega' ? TAXA_ENTREGA : 0;
  const titulo = acompanhamento
    ? `*Novo pedido ${acompanhamento.codigo} - Brasa Nobre*`
    : '*Novo pedido - Brasa Nobre*';
  const linhas: string[] = [titulo, ''];

  for (const item of itens) {
    const total = formatarPreco(precoDoItem(item));
    linhas.push(`${item.quantidade}x ${item.produto.nome} - ${total}`);
    const escolhas = descreverEscolhas(item.escolhas);
    if (escolhas) linhas.push(`   _${escolhas}_`);
  }

  linhas.push('', `Subtotal: ${formatarPreco(subtotal)}`);
  if (taxa > 0) linhas.push(`Entrega: ${formatarPreco(taxa)}`);
  linhas.push(`*Total: ${formatarPreco(subtotal + taxa)}*`, '');

  linhas.push(`Nome: ${cliente.nome.trim()}`);
  if (cliente.entrega === 'entrega') {
    const { endereco, numero, bairro } = cliente;
    linhas.push(`Entregar em: ${endereco.trim()}, ${numero.trim()} - ${bairro.trim()}`);
  } else {
    linhas.push('Vou retirar no balcão');
  }

  let pagamento = NOMES_PAGAMENTO[cliente.pagamento];
  if (cliente.pagamento === 'dinheiro') {
    const troco = valorDoTroco(cliente.troco);
    if (troco !== null) pagamento += ` (troco para ${formatarPreco(troco)})`;
    else if (cliente.troco.trim()) pagamento += ` (troco para ${cliente.troco.trim()})`;
    else pagamento += ' (não precisa de troco)';
  }
  linhas.push(`Pagamento: ${pagamento}`);

  if (cliente.observacao.trim()) linhas.push(`Observação: ${cliente.observacao.trim()}`);
  if (acompanhamento) linhas.push('', `Acompanhe o pedido: ${acompanhamento.link}`);

  return linhas.join('\n');
}

/**
 * Lê o valor digitado no campo de troco. Aceita "100", "R$ 100", "100,50" e "1.000".
 * Devolve null se estiver vazio ou não tiver número.
 */
export function valorDoTroco(texto: string): number | null {
  const limpo = texto.replace(/[^\d,.]/g, '');
  if (!limpo) return null;
  // No Brasil o ponto separa milhar e a vírgula separa os centavos.
  const valor = Number(limpo.replace(/\./g, '').replace(',', '.'));
  return Number.isFinite(valor) && valor > 0 ? valor : null;
}

/** Notas redondas que fazem sentido pedir troco para esse total. Ex: total 51 → 60, 100, 200. */
export function sugestoesDeTroco(total: number, limite = 3): number[] {
  // Primeiro a próxima dezena (ex: 60 para 51), depois notas redondas maiores.
  const dezena = Math.floor(total / 10) * 10 + 10;
  const notas = [dezena, 50, 100, 150, 200, 300, 500].filter((n) => n > total);
  return [...new Set(notas)].sort((a, b) => a - b).slice(0, limite);
}

export function linkWhatsApp(mensagem: string, numero = WHATSAPP_NUMERO): string {
  return `https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}`;
}
