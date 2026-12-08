import { CARDAPIO } from '../data/cardapio';
import {
  chaveDoItem,
  descreverEscolhas,
  escolhasPadrao,
  normalizarEscolhas,
  precoUnitario,
} from './personalizacao';

const produto = (id: string) => CARDAPIO.find((p) => p.id === id)!;

describe('personalizacao', () => {
  it('padrão: ao ponto para carne, sem ponto para frango e fritas', () => {
    expect(escolhasPadrao(produto('smash-nobre'))).toEqual({ ponto: 'ponto', adicionais: [] });
    expect(escolhasPadrao(produto('frango-crocante'))).toEqual({ adicionais: [] });
    expect(escolhasPadrao(produto('fritas-da-casa'))).toEqual({ adicionais: [] });
  });

  it('normaliza: ordena, tira repetidos e ignora o que não existe', () => {
    const escolhas = normalizarEscolhas(produto('smash-nobre'), {
      ponto: 'mal',
      adicionais: ['cheddar', 'bacon', 'cheddar', 'abacaxi'],
    });
    expect(escolhas).toEqual({ ponto: 'mal', adicionais: ['bacon', 'cheddar'] });
    // Fritas não aceitam adicionais.
    expect(normalizarEscolhas(produto('fritas-da-casa'), { adicionais: ['bacon'] })).toEqual({
      adicionais: [],
    });
  });

  it('calcula preço, chave e texto', () => {
    const smash = produto('smash-nobre');
    const escolhas = { ponto: 'bem' as const, adicionais: ['blend', 'cebola'] };
    expect(precoUnitario(smash, escolhas)).toBe(44 + 12 + 5);
    expect(chaveDoItem(smash, escolhas)).toBe('smash-nobre|bem|blend,cebola');
    expect(descreverEscolhas(escolhas)).toBe(
      'Bem passado · + Blend extra de 90g, Cebola caramelizada',
    );
    expect(descreverEscolhas({ adicionais: [] })).toBe('');
  });
});
