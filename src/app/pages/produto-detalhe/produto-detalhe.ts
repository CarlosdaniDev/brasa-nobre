import { NgOptimizedImage } from '@angular/common';
import { Component, computed, effect, inject, input, linkedSignal } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { ProdutoCard } from '../../components/produto-card/produto-card';
import { ADICIONAIS, CARDAPIO, CATEGORIAS, PONTOS } from '../../data/cardapio';
import { Escolhas, PontoCarne } from '../../models/produto';
import { CarrinhoService } from '../../services/carrinho.service';
import { formatarPreco } from '../../utils/pedido';
import { escolhasPadrao, precoUnitario } from '../../utils/personalizacao';
import { sugestoesPara } from '../../utils/sugestoes';

@Component({
  selector: 'app-produto-detalhe',
  imports: [NgOptimizedImage, RouterLink, ProdutoCard],
  templateUrl: './produto-detalhe.html',
  styleUrl: './produto-detalhe.css',
})
export class ProdutoDetalhe {
  /** Vem direto do endereço "/cardapio/:id" (withComponentInputBinding). */
  readonly id = input.required<string>();

  private readonly carrinho = inject(CarrinhoService);
  private readonly titulo = inject(Title);
  private readonly meta = inject(Meta);

  protected readonly formatar = formatarPreco;
  protected readonly pontos = PONTOS;
  protected readonly adicionais = ADICIONAIS;
  protected readonly produto = computed(() => CARDAPIO.find((p) => p.id === this.id()));
  protected readonly categoria = computed(
    () => CATEGORIAS.find((c) => c.id === this.produto()?.categoria)?.nome ?? '',
  );
  /** Escolhas da pessoa. linkedSignal volta para o padrão sempre que troca de lanche. */
  protected readonly escolhas = linkedSignal<Escolhas>(() => {
    const produto = this.produto();
    return produto ? escolhasPadrao(produto) : { adicionais: [] };
  });
  /** Preço de uma unidade já com os adicionais marcados. */
  protected readonly precoAtual = computed(() => {
    const produto = this.produto();
    return produto ? precoUnitario(produto, this.escolhas()) : 0;
  });
  protected readonly quantidade = computed(() => this.carrinho.quantidadeDe(this.id()));
  protected readonly sugestoes = computed(() => {
    const produto = this.produto();
    return produto ? sugestoesPara(produto, CARDAPIO) : [];
  });

  constructor() {
    // Cada lanche tem seu próprio título na aba do navegador e descrição para o Google.
    effect(() => {
      const produto = this.produto();
      this.titulo.setTitle(
        produto ? `${produto.nome} · Brasa Nobre` : 'Item não encontrado · Brasa Nobre',
      );
      if (produto) this.meta.updateTag({ name: 'description', content: produto.descricao });
    });
  }

  protected escolherPonto(ponto: PontoCarne): void {
    this.escolhas.update((e) => ({ ...e, ponto }));
  }

  protected temAdicional(id: string): boolean {
    return this.escolhas().adicionais.includes(id);
  }

  protected alternarAdicional(id: string): void {
    this.escolhas.update((e) => ({
      ...e,
      adicionais: e.adicionais.includes(id)
        ? e.adicionais.filter((a) => a !== id)
        : [...e.adicionais, id],
    }));
  }

  protected adicionar(): void {
    const produto = this.produto();
    if (produto) this.carrinho.adicionar(produto, this.escolhas());
  }
}
