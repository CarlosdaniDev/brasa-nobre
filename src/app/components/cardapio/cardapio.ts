import { Component, ElementRef, computed, signal, viewChildren } from '@angular/core';
import { CARDAPIO, CATEGORIAS } from '../../data/cardapio';
import { RevelarDirective } from '../../directives/revelar.directive';
import { Filtro, filtrarCardapio } from '../../utils/busca';
import { ProdutoCard } from '../produto-card/produto-card';

@Component({
  selector: 'app-cardapio',
  imports: [ProdutoCard, RevelarDirective],
  templateUrl: './cardapio.html',
  styleUrl: './cardapio.css',
})
export class Cardapio {
  protected readonly abas: { id: Filtro; nome: string }[] = [
    ...CATEGORIAS,
    { id: 'todos', nome: 'Todos' },
  ];
  protected readonly filtro = signal<Filtro>('burgers');
  protected readonly busca = signal('');
  protected readonly buscando = computed(() => this.busca().trim().length > 0);
  protected readonly produtos = computed(() =>
    filtrarCardapio(CARDAPIO, this.filtro(), this.busca()),
  );

  private readonly botoesAba = viewChildren<ElementRef<HTMLButtonElement>>('aba');

  protected escolher(id: Filtro): void {
    this.filtro.set(id);
    this.busca.set('');
  }

  /** Setas, Home e End mudam de aba, como o teclado espera numa lista de abas. */
  protected teclaNasAbas(evento: KeyboardEvent, indice: number): void {
    const total = this.abas.length;
    const destinos: Record<string, number> = {
      ArrowRight: (indice + 1) % total,
      ArrowLeft: (indice - 1 + total) % total,
      Home: 0,
      End: total - 1,
    };
    const destino = destinos[evento.key];
    if (destino === undefined) return;
    evento.preventDefault();
    this.escolher(this.abas[destino].id);
    this.botoesAba()[destino]?.nativeElement.focus();
  }
}
