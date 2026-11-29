import { Component, effect, inject, signal } from '@angular/core';
import { CarrinhoService } from '../../services/carrinho.service';
import { formatarPreco } from '../../utils/pedido';

/** Mostra "Adicionado ao pedido" por alguns segundos e a barra fixa do carrinho no celular. */
@Component({
  selector: 'app-aviso',
  templateUrl: './aviso.html',
  styleUrl: './aviso.css',
})
export class Aviso {
  protected readonly carrinho = inject(CarrinhoService);
  protected readonly formatar = formatarPreco;
  protected readonly mensagem = signal<string | null>(null);
  private temporizador?: ReturnType<typeof setTimeout>;

  constructor() {
    effect(() => {
      const produto = this.carrinho.ultimoAdicionado();
      if (!produto) return;
      this.mensagem.set(`${produto.nome} adicionado`);
      clearTimeout(this.temporizador);
      this.temporizador = setTimeout(() => this.mensagem.set(null), 2600);
    });
  }
}
