import { Component, inject } from '@angular/core';
import { Meta } from '@angular/platform-browser';
import { Cardapio } from '../../components/cardapio/cardapio';
import { Hero } from '../../components/hero/hero';
import { NossaBrasa } from '../../components/nossa-brasa/nossa-brasa';

/** Página inicial: tudo o que antes ficava direto no App. */
@Component({
  selector: 'app-inicio',
  imports: [Hero, Cardapio, NossaBrasa],
  template: `
    <app-hero />
    <app-cardapio />
    <app-nossa-brasa />
  `,
})
export class Inicio {
  constructor() {
    // A página de um lanche troca a descrição; ao voltar, a da página inicial é restaurada.
    inject(Meta).updateTag({
      name: 'description',
      content:
        'Brasa Nobre: hambúrguer artesanal na brasa de lenha. Monte seu pedido e envie pelo WhatsApp. Projeto fictício de portfólio.',
    });
  }
}
