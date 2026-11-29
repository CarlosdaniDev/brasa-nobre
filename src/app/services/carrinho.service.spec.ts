import { TestBed } from '@angular/core/testing';
import { CARDAPIO } from '../data/cardapio';
import { CarrinhoService } from './carrinho.service';

describe('CarrinhoService', () => {
  const [primeiro, segundo] = CARDAPIO;
  let carrinho: CarrinhoService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
    carrinho = TestBed.inject(CarrinhoService);
  });

  it('começa vazio', () => {
    expect(carrinho.itens()).toEqual([]);
    expect(carrinho.quantidadeTotal()).toBe(0);
  });

  it('soma quantidade quando adiciona o mesmo produto', () => {
    carrinho.adicionar(primeiro);
    carrinho.adicionar(primeiro);
    carrinho.adicionar(segundo);
    expect(carrinho.quantidadeDe(primeiro.id)).toBe(2);
    expect(carrinho.quantidadeTotal()).toBe(3);
    expect(carrinho.subtotal()).toBe(primeiro.preco * 2 + segundo.preco);
  });

  it('remove o item quando a quantidade chega a zero', () => {
    carrinho.adicionar(primeiro);
    carrinho.alterarQuantidade(primeiro.id, -1);
    expect(carrinho.itens()).toEqual([]);
  });

  it('guarda o pedido no navegador e recupera depois', () => {
    carrinho.adicionar(segundo);
    TestBed.tick();
    TestBed.resetTestingModule();
    const novo = TestBed.inject(CarrinhoService);
    expect(novo.quantidadeDe(segundo.id)).toBe(1);
  });
});
