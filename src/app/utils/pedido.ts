import { ItemCarrinho } from '../models/produto';

export const WHATSAPP_NUMERO = '5531995312787';
export const TAXA_ENTREGA = 7;

export type FormaEntrega = 'entrega' | 'retirada';
export type FormaPagamento = 'pix' | 'cartao' | 'dinheiro';

export interface DadosCliente {
  nome: string;
  entrega: FormaEntrega;
  cep: string;
  endereco: string;
  numero: string;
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
  return itens.reduce((soma, item) => soma + item.produto.preco * item.quantidade, 0);
}

export function montarMensagem(itens: ItemCarrinho[], cliente: DadosCliente): string {
  const subtotal = calcularSubtotal(itens);
  const taxa = cliente.entrega === 'entrega' ? TAXA_ENTREGA : 0;
  const linhas: string[] = ['*Novo pedido - Brasa Nobre*', ''];

  for (const item of itens) {
    const total = formatarPreco(item.produto.preco * item.quantidade);
    linhas.push(`${item.quantidade}x ${item.produto.nome} - ${total}`);
  }

  linhas.push('', `Subtotal: ${formatarPreco(subtotal)}`);
  if (taxa > 0) linhas.push(`Entrega: ${formatarPreco(taxa)}`);
  linhas.push(`*Total: ${formatarPreco(subtotal + taxa)}*`, '');

  linhas.push(`Nome: ${cliente.nome.trim()}`);
  if (cliente.entrega === 'entrega') {
    let endereco = `${cliente.endereco.trim()}, nº ${cliente.numero.trim()}`;
    if (cliente.cep.trim()) endereco += ` (CEP ${cliente.cep.trim()})`;
    linhas.push(`Entregar em: ${endereco}`);
  } else {
    linhas.push('Vou retirar no balcão');
  }

  let pagamento = NOMES_PAGAMENTO[cliente.pagamento];
  if (cliente.pagamento === 'dinheiro' && cliente.troco.trim()) {
    pagamento += ` (troco para ${cliente.troco.trim()})`;
  }
  linhas.push(`Pagamento: ${pagamento}`);

  if (cliente.observacao.trim()) linhas.push(`Observação: ${cliente.observacao.trim()}`);

  return linhas.join('\n');
}

export function linkWhatsApp(mensagem: string, numero = WHATSAPP_NUMERO): string {
  return `https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}`;
}
