import { CARDAPIO } from '../data/cardapio';
import { sugestoesPara } from './sugestoes';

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
