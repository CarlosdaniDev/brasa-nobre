import { CARDAPIO } from '../data/cardapio';
import { Escolhas, ItemCarrinho, Produto } from '../models/produto';
import { chaveDoItem, escolhasPadrao } from './personalizacao';
import {
  DadosCliente,
  calcularSubtotal,
  formatarPreco,
  linkWhatsApp,
  montarMensagem,
  sugestoesDeTroco,
  valorDoTroco,
} from './pedido';

const smash = CARDAPIO.find((p) => p.id === 'smash-nobre')!;
const fritas = CARDAPIO.find((p) => p.id === 'fritas-da-casa')!;

function item(produto: Produto, quantidade: number, escolhas?: Escolhas): ItemCarrinho {
  const e = escolhas ?? escolhasPadrao(produto);
  return { chave: chaveDoItem(produto, e), produto, escolhas: e, quantidade };
}

const itens: ItemCarrinho[] = [item(smash, 2), item(fritas, 1)];

const cliente: DadosCliente = {
  nome: '  Ana ',
  entrega: 'entrega',
  endereco: 'Rua das Flores',
  numero: '10, apto 2',
  bairro: 'Centro',
  pagamento: 'pix',
  troco: '',
  observacao: '',
};

describe('pedido', () => {
  it('formata preço em reais', () => {
    expect(formatarPreco(44)).toBe('R$ 44,00');
    expect(formatarPreco(1234.5)).toBe('R$ 1.234,50');
  });

  it('soma o subtotal pela quantidade', () => {
    expect(calcularSubtotal(itens)).toBe(44 * 2 + 18);
  });

  it('monta a mensagem de entrega com taxa e total', () => {
    const msg = montarMensagem(itens, cliente);
    expect(msg).toContain('2x Smash Nobre - R$ 88,00');
    expect(msg).toContain('1x Fritas da Casa - R$ 18,00');
    expect(msg).toContain('Entrega: R$ 7,00');
    expect(msg).toContain('*Total: R$ 113,00*');
    expect(msg).toContain('Nome: Ana');
    expect(msg).toContain('Entregar em: Rua das Flores, 10, apto 2 - Centro');
    expect(msg).toContain('Pagamento: Pix');
    expect(msg).not.toContain('Observação');
  });

  it('soma os adicionais no preço e escreve as escolhas embaixo do lanche', () => {
    const personalizado = item(smash, 2, { ponto: 'mal', adicionais: ['bacon', 'cheddar'] });
    expect(calcularSubtotal([personalizado])).toBe((44 + 6 + 4) * 2);
    const msg = montarMensagem([personalizado], { ...cliente, entrega: 'retirada' });
    expect(msg).toContain(
      '2x Smash Nobre - R$ 108,00\n   _Mal passado · + Bacon extra, Cheddar extra_',
    );
  });

  it('retirada não cobra entrega e mostra troco e observação', () => {
    const msg = montarMensagem(itens, {
      ...cliente,
      entrega: 'retirada',
      pagamento: 'dinheiro',
      troco: 'R$ 150',
      observacao: 'sem cebola',
    });
    expect(msg).not.toContain('Entrega:');
    expect(msg).toContain('*Total: R$ 106,00*');
    expect(msg).toContain('Vou retirar no balcão');
    expect(msg).toContain('Pagamento: Dinheiro (troco para R$ 150,00)');
    expect(msg).toContain('Observação: sem cebola');
  });

  it('gera o link do WhatsApp com o número e o texto codificado', () => {
    const link = linkWhatsApp('Olá & tchau');
    expect(link).toBe('https://wa.me/5531995312787?text=Ol%C3%A1%20%26%20tchau');
  });

  it('lê o valor do troco em vários formatos', () => {
    expect(valorDoTroco('100')).toBe(100);
    expect(valorDoTroco('R$ 100')).toBe(100);
    expect(valorDoTroco('100,50')).toBe(100.5);
    expect(valorDoTroco('1.000')).toBe(1000);
    expect(valorDoTroco('')).toBeNull();
    expect(valorDoTroco('cem')).toBeNull();
  });

  it('sugere notas maiores que o total', () => {
    expect(sugestoesDeTroco(51)).toEqual([60, 100, 150]);
    expect(sugestoesDeTroco(40)).toEqual([50, 100, 150]);
    expect(sugestoesDeTroco(120)).toEqual([130, 150, 200]);
  });

  it('dinheiro sem troco avisa que não precisa', () => {
    const msg = montarMensagem(itens, { ...cliente, pagamento: 'dinheiro', troco: '' });
    expect(msg).toContain('Pagamento: Dinheiro (não precisa de troco)');
  });

  it('com acompanhamento, põe o número no título e o link no fim', () => {
    const mensagem = montarMensagem(itens, cliente, {
      codigo: '#0042',
      link: 'https://exemplo.com/pedido/abc',
    });
    expect(mensagem.split('\n')[0]).toBe('*Novo pedido #0042 - Brasa Nobre*');
    expect(mensagem.endsWith('Acompanhe o pedido: https://exemplo.com/pedido/abc')).toBe(true);
  });
});
