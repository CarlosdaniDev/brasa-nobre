import { Component } from '@angular/core';
import { Aviso } from './components/aviso/aviso';
import { Cardapio } from './components/cardapio/cardapio';
import { Carrinho } from './components/carrinho/carrinho';
import { Hero } from './components/hero/hero';
import { NossaBrasa } from './components/nossa-brasa/nossa-brasa';
import { Rodape } from './components/rodape/rodape';
import { Topo } from './components/topo/topo';

@Component({
  selector: 'app-root',
  imports: [Topo, Hero, Cardapio, NossaBrasa, Rodape, Carrinho, Aviso],
  template: `
    <app-topo />
    <main>
      <app-hero />
      <app-cardapio />
      <app-nossa-brasa />
    </main>
    <app-rodape />
    <app-aviso />
    <app-carrinho />
  `,
})
export class App {}
