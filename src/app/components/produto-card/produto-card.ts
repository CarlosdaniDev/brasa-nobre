import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Produto } from '../../models/produto';
import { CarrinhoService } from '../../services/carrinho.service';
import { formatarPreco } from '../../utils/pedido';

@Component({
  selector: 'app-produto-card',
  imports: [RouterLink],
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

  protected adicionar(): void {
    this.carrinho.adicionar(this.produto());
  }
}
