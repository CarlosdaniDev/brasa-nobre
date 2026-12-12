import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { WHATSAPP_NUMERO } from '../../utils/pedido';
import { SeloHorario } from '../selo-horario/selo-horario';

@Component({
  selector: 'app-hero',
  imports: [RouterLink, SeloHorario],
  templateUrl: './hero.html',
  styleUrl: './hero.css',
})
export class Hero {
  protected readonly linkWhatsApp = `https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent('Olá! Gostaria de fazer um pedido na Brasa Nobre.')}`;
}
