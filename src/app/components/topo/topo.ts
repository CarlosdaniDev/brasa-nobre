import { ViewportScroller } from '@angular/common';
import { Component, HostListener, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CarrinhoService } from '../../services/carrinho.service';
import { PedidosService } from '../../services/pedidos.service';
import { formatarCodigo } from '../../utils/acompanhamento';

@Component({
  selector: 'app-topo',
  imports: [RouterLink],
  templateUrl: './topo.html',
  styleUrl: './topo.css',
})
export class Topo {
  protected readonly carrinho = inject(CarrinhoService);
  protected readonly rolou = signal(false);
  /** Atalho para acompanhar o último pedido feito neste aparelho. */
  protected readonly ultimoPedido = inject(PedidosService).ultimo;
  protected readonly codigo = formatarCodigo;

  private readonly rolagem = inject(ViewportScroller);

  /** O contato fica no rodapé de todas as páginas: só rola até ele, sem trocar de página. */
  protected irParaContato(evento: Event): void {
    evento.preventDefault();
    this.rolagem.scrollToAnchor('contato');
  }

  @HostListener('window:scroll')
  aoRolar(): void {
    this.rolou.set(window.scrollY > 40);
  }
}
