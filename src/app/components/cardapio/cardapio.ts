import { Component, computed, signal } from '@angular/core';
import { CARDAPIO, CATEGORIAS } from '../../data/cardapio';
import { RevelarDirective } from '../../directives/revelar.directive';
import { Categoria } from '../../models/produto';
import { ProdutoCard } from '../produto-card/produto-card';

@Component({
  selector: 'app-cardapio',
  imports: [ProdutoCard, RevelarDirective],
  templateUrl: './cardapio.html',
  styleUrl: './cardapio.css',
})
export class Cardapio {
  protected readonly categorias = CATEGORIAS;
  protected readonly categoria = signal<Categoria>('burgers');
  protected readonly produtos = computed(() =>
    CARDAPIO.filter((p) => p.categoria === this.categoria()),
  );
}
