import { Component, HostListener, inject, signal } from '@angular/core';
import { CarrinhoService } from '../../services/carrinho.service';

@Component({
  selector: 'app-topo',
  templateUrl: './topo.html',
  styleUrl: './topo.css',
})
export class Topo {
  protected readonly carrinho = inject(CarrinhoService);
  protected readonly rolou = signal(false);

  @HostListener('window:scroll')
  aoRolar(): void {
    this.rolou.set(window.scrollY > 40);
  }
}
