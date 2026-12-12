import { NgOptimizedImage } from '@angular/common';
import { Component, ElementRef, computed, inject, input, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Produto } from '../../models/produto';
import { CarrinhoService } from '../../services/carrinho.service';
import { formatarPreco } from '../../utils/pedido';

@Component({
  selector: 'app-produto-card',
  imports: [NgOptimizedImage, RouterLink],
  templateUrl: './produto-card.html',
  styleUrl: './produto-card.css',
})
export class ProdutoCard {
  readonly produto = input.required<Produto>();

  private readonly carrinho = inject(CarrinhoService);
  protected readonly link = computed(() => ['/cardapio', this.produto().id]);
  protected readonly quantidade = computed(() => this.carrinho.quantidadeDe(this.produto().id));
  protected readonly preco = computed(() =>
    formatarPreco(this.produto().preco).replace('R$', '').replace(',00', '').trim(),
  );

  private readonly botaoMais = viewChild.required<ElementRef<HTMLButtonElement>>('botaoMais');

  protected adicionar(): void {
    this.carrinho.adicionar(this.produto());
  }

  protected tirar(): void {
    this.carrinho.tirarUm(this.produto().id);
    // Se zerou, o "−" some: o foco passa para o "+" em vez de se perder na página.
    if (this.quantidade() === 0) this.botaoMais().nativeElement.focus();
  }
}
