import { ViewportScroller } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Aviso } from './components/aviso/aviso';
import { Carrinho } from './components/carrinho/carrinho';
import { Rodape } from './components/rodape/rodape';
import { Topo } from './components/topo/topo';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Topo, Rodape, Carrinho, Aviso],
  template: `
    <app-topo />
    <main>
      <router-outlet />
    </main>
    <app-rodape />
    <app-aviso />
    <app-carrinho />
  `,
})
export class App {
  constructor() {
    // Ao rolar até uma seção, desconta a altura do topo fixo (80px).
    inject(ViewportScroller).setOffset([0, 80]);
  }
}
