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
    carrinho.alterarQuantidade(carrinho.itens()[0].chave, -1);
    expect(carrinho.itens()).toEqual([]);
  });

  it('guarda o pedido no navegador e recupera depois', () => {
    carrinho.adicionar(segundo);
    TestBed.tick();
    TestBed.resetTestingModule();
    const novo = TestBed.inject(CarrinhoService);
    expect(novo.quantidadeDe(segundo.id)).toBe(1);
  });

  it('mesmo lanche com escolhas diferentes vira outra linha', () => {
    carrinho.adicionar(primeiro);
    carrinho.adicionar(primeiro, { ponto: 'bem', adicionais: ['cheddar', 'bacon'] });
    carrinho.adicionar(primeiro, { ponto: 'bem', adicionais: ['bacon', 'cheddar'] });
    expect(carrinho.itens()).toHaveLength(2);
    expect(carrinho.itens()[1].quantidade).toBe(2);
    expect(carrinho.quantidadeDe(primeiro.id)).toBe(3);
    expect(carrinho.subtotal()).toBe(primeiro.preco * 3 + (6 + 4) * 2);
  });

  it('guarda as escolhas e entende pedido salvo no formato antigo', () => {
    carrinho.adicionar(primeiro, { ponto: 'mal', adicionais: ['blend'] });
    TestBed.tick();
    TestBed.resetTestingModule();
    expect(TestBed.inject(CarrinhoService).itens()[0].escolhas).toEqual({
      ponto: 'mal',
      adicionais: ['blend'],
    });

    // Formato de antes da personalização: só id e quantidade.
    localStorage.setItem(
      'brasa-nobre:carrinho',
      JSON.stringify([{ id: primeiro.id, quantidade: 2 }]),
    );
    TestBed.resetTestingModule();
    const antigo = TestBed.inject(CarrinhoService).itens()[0];
    expect(antigo.quantidade).toBe(2);
    expect(antigo.escolhas).toEqual({ ponto: 'ponto', adicionais: [] });
  });

  it('tira um pelo cardápio, começando pela última versão adicionada', () => {
    carrinho.adicionar(primeiro);
    carrinho.adicionar(primeiro, { ponto: 'mal', adicionais: ['bacon'] });
    carrinho.tirarUm(primeiro.id);
    expect(carrinho.itens()).toHaveLength(1);
    expect(carrinho.itens()[0].escolhas.adicionais).toEqual([]);
    carrinho.tirarUm(primeiro.id);
    carrinho.tirarUm(primeiro.id); // sem nada no pedido: não quebra
    expect(carrinho.itens()).toEqual([]);
  });

  it('guarda o último pedido e coloca ele de volta no carrinho', () => {
    carrinho.adicionar(primeiro, { ponto: 'mal', adicionais: ['bacon'] });
    carrinho.adicionar(segundo);
    carrinho.guardarComoUltimo();
    carrinho.limpar();
    expect(carrinho.itens()).toEqual([]);

    // Mesmo depois de fechar e abrir o site, o último pedido continua lá.
    TestBed.resetTestingModule();
    const depois = TestBed.inject(CarrinhoService);
    expect(depois.ultimoPedido()).toHaveLength(2);
    depois.pedirDeNovo();
    expect(depois.quantidadeTotal()).toBe(2);
    expect(depois.itens()[0].escolhas).toEqual({ ponto: 'mal', adicionais: ['bacon'] });
  });
});
