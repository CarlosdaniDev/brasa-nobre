import { CARDAPIO } from '../data/cardapio';
import { ItemCarrinho } from '../models/produto';
import {
  DadosCliente,
  calcularSubtotal,
  formatarPreco,
  linkWhatsApp,
  montarMensagem,
} from './pedido';

const smash = CARDAPIO.find((p) => p.id === 'smash-nobre')!;
const fritas = CARDAPIO.find((p) => p.id === 'fritas-da-casa')!;

const itens: ItemCarrinho[] = [
  { produto: smash, quantidade: 2 },
  { produto: fritas, quantidade: 1 },
];

const cliente: DadosCliente = {
  nome: '  Ana ',
  entrega: 'entrega',
  cep: '35680-000',
  endereco: 'Rua das Flores, Centro, Itaúna/MG',
  numero: '10, apto 2',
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
    expect(msg).toContain(
      'Entregar em: Rua das Flores, Centro, Itaúna/MG, nº 10, apto 2 (CEP 35680-000)',
    );
    expect(msg).toContain('Pagamento: Pix');
    expect(msg).not.toContain('Observação');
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
    expect(msg).toContain('Pagamento: Dinheiro (troco para R$ 150)');
    expect(msg).toContain('Observação: sem cebola');
  });

  it('gera o link do WhatsApp com o número e o texto codificado', () => {
    const link = linkWhatsApp('Olá & tchau');
    expect(link).toBe('https://wa.me/5531995312787?text=Ol%C3%A1%20%26%20tchau');
  });
});
