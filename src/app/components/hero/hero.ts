import { Component } from '@angular/core';
import { WHATSAPP_NUMERO } from '../../utils/pedido';

@Component({
  selector: 'app-hero',
  templateUrl: './hero.html',
  styleUrl: './hero.css',
})
export class Hero {
  protected readonly linkWhatsApp = `https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent('Olá! Gostaria de fazer um pedido na Brasa Nobre.')}`;
}
