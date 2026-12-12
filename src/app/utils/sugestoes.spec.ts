import { CARDAPIO } from '../data/cardapio';
import { acompanhamentoSugerido, bebidaSugerida, sugestoesPara } from './sugestoes';

describe('sugestoesPara', () => {
  it('sugere 3 itens de outras categorias e nunca o próprio', () => {
    const smash = CARDAPIO.find((p) => p.id === 'smash-nobre')!;
    const sugestoes = sugestoesPara(smash, CARDAPIO);
    expect(sugestoes).toHaveLength(3);
    expect(sugestoes.every((p) => p.categoria !== 'burgers')).toBe(true);
  });

  it('completa com a mesma categoria quando faltam outras', () => {
    const [a, b, c] = CARDAPIO.filter((p) => p.categoria === 'burgers');
    expect(sugestoesPara(a, [a, b, c])).toEqual([b, c]);
  });
});

describe('acompanhamentoSugerido', () => {
  const lanche = CARDAPIO.find((p) => p.id === 'smash-nobre')!;
  const combo = CARDAPIO.find((p) => p.id === 'combo-nobre')!;
  const fritas = CARDAPIO.find((p) => p.id === 'fritas-da-casa')!;

  it('sugere batata quando só tem lanche', () => {
    expect(acompanhamentoSugerido([{ produto: lanche }], CARDAPIO)).toBe(fritas);
  });

  it('não sugere se já tem batata ou combo', () => {
    expect(acompanhamentoSugerido([{ produto: lanche }, { produto: fritas }], CARDAPIO)).toBeNull();
    expect(acompanhamentoSugerido([{ produto: lanche }, { produto: combo }], CARDAPIO)).toBeNull();
  });

  it('bebida não conta como batata', () => {
    const coca = CARDAPIO.find((p) => p.id === 'coca-cola')!;
    expect(acompanhamentoSugerido([{ produto: lanche }, { produto: coca }], CARDAPIO)).toBe(fritas);
  });

  it('não sugere com o carrinho vazio', () => {
    expect(acompanhamentoSugerido([], CARDAPIO)).toBeNull();
  });
});

describe('bebidaSugerida', () => {
  const combo = CARDAPIO.find((p) => p.id === 'combo-nobre')!;
  const coca = CARDAPIO.find((p) => p.id === 'coca-cola')!;

  it('sugere bebida quando tem comida e nada para beber', () => {
    expect(bebidaSugerida([{ produto: combo }], CARDAPIO)).toBe(coca);
  });

  it('não sugere se já tem bebida ou se o pedido está vazio', () => {
    expect(bebidaSugerida([{ produto: combo }, { produto: coca }], CARDAPIO)).toBeNull();
    expect(bebidaSugerida([], CARDAPIO)).toBeNull();
  });
});
