import { Component, computed, effect, inject, input } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { ProdutoCard } from '../../components/produto-card/produto-card';
import { CARDAPIO, CATEGORIAS } from '../../data/cardapio';
import { CarrinhoService } from '../../services/carrinho.service';
import { formatarPreco } from '../../utils/pedido';
import { sugestoesPara } from '../../utils/sugestoes';

@Component({
  selector: 'app-produto-detalhe',
  imports: [RouterLink, ProdutoCard],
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
  protected readonly produto = computed(() => CARDAPIO.find((p) => p.id === this.id()));
  protected readonly categoria = computed(
    () => CATEGORIAS.find((c) => c.id === this.produto()?.categoria)?.nome ?? '',
  );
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

  protected adicionar(): void {
    const produto = this.produto();
    if (produto) this.carrinho.adicionar(produto);
  }
}
