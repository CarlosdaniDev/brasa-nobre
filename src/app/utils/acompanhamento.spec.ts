import { CARDAPIO } from '../data/cardapio';
import { ItemCarrinho } from '../models/produto';
import {
  PedidoAcompanhado,
  acaoDaCozinha,
  formatarCodigo,
  formatarHora,
  linhaDoTempo,
  nomeDoStatus,
  paraRegistro,
  pedidoLembrado,
  lembrarPedido,
  proximoStatus,
} from './acompanhamento';
import { DadosCliente } from './pedido';

const smash = CARDAPIO.find((p) => p.personalizacao?.ponto)!;
const item: ItemCarrinho = {
  chave: 'x',
  produto: smash,
  escolhas: { ponto: 'mal', adicionais: ['bacon'] },
  quantidade: 2,
};
const cliente: DadosCliente = {
  nome: '  Ana Souza ',
  entrega: 'entrega',
  endereco: 'Rua das Flores ',
  numero: '120',
  bairro: 'Centro',
  pagamento: 'pix',
  troco: '50',
  observacao: '',
};

function pedido(parcial: Partial<PedidoAcompanhado>): PedidoAcompanhado {
  return {
    id: 'abc',
    codigo: 7,
    criado_em: '2026-12-15T23:00:00Z',
    status: 'recebido',
    historico: { recebido: '2026-12-15T23:00:00Z' },
    nome: 'Ana',
    entrega: 'entrega',
    pagamento: 'pix',
    itens: [],
    subtotal: 0,
    taxa: 0,
    total: 0,
    ...parcial,
  };
}

describe('acompanhamento do pedido', () => {
  it('monta o registro do banco com preços e escolhas em texto', () => {
    const registro = paraRegistro([item], cliente);
    expect(registro.nome).toBe('Ana Souza');
    expect(registro.endereco).toBe('Rua das Flores');
    expect(registro.troco).toBe(''); // troco só conta no dinheiro
    expect(registro.taxa).toBe(7);
    expect(registro.itens[0]).toEqual({
      nome: smash.nome,
      quantidade: 2,
      detalhes: 'Mal passado · + Bacon extra',
      preco: registro.subtotal,
    });
  });

  it('não guarda endereço quando a pessoa vai retirar', () => {
    const registro = paraRegistro([item], { ...cliente, entrega: 'retirada' });
    expect(registro.endereco).toBe('');
    expect(registro.taxa).toBe(0);
  });

  it('formata o número do pedido e a hora de Brasília', () => {
    expect(formatarCodigo(42)).toBe('#0042');
    expect(formatarHora('2026-12-15T23:14:00Z')).toBe('20:14');
  });

  it('avança na ordem certa e para no fim', () => {
    expect(proximoStatus('recebido')).toBe('preparo');
    expect(proximoStatus('preparo')).toBe('saiu');
    expect(proximoStatus('saiu')).toBe('entregue');
    expect(proximoStatus('entregue')).toBeNull();
    expect(proximoStatus('cancelado')).toBeNull();
  });

  it('usa palavras de balcão quando é retirada', () => {
    expect(nomeDoStatus('saiu', 'entrega')).toBe('Saiu para entrega');
    expect(nomeDoStatus('saiu', 'retirada')).toBe('Pronto para retirar');
    expect(acaoDaCozinha('preparo', 'retirada')).toBe('Avisar que está pronto');
    expect(acaoDaCozinha('saiu', 'entrega')).toBe('Marcar como entregue');
    expect(acaoDaCozinha('entregue', 'entrega')).toBeNull();
  });

  it('marca na linha do tempo o que já foi, o atual e o que falta', () => {
    const passos = linhaDoTempo(
      pedido({
        status: 'preparo',
        historico: { recebido: '2026-12-15T23:00:00Z', preparo: '2026-12-15T23:05:00Z' },
      }),
    );
    expect(passos.map((p) => p.estado)).toEqual(['feito', 'atual', 'falta', 'falta']);
    expect(passos.map((p) => p.hora)).toEqual(['20:00', '20:05', '', '']);
    const fim = linhaDoTempo(pedido({ status: 'entregue' }));
    expect(fim.map((p) => p.estado)).toEqual(['feito', 'feito', 'feito', 'feito']);
  });

  it('lembra o último pedido por 12 horas', () => {
    localStorage.clear();
    lembrarPedido({ id: 'abc', codigo: 7, criadoEm: 1000 });
    expect(pedidoLembrado(1000 + 60_000)?.codigo).toBe(7);
    expect(pedidoLembrado(1000 + 13 * 60 * 60 * 1000)).toBeNull();
  });
});
