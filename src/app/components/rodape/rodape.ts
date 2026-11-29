import { Component } from '@angular/core';
import { WHATSAPP_NUMERO } from '../../utils/pedido';

@Component({
  selector: 'app-rodape',
  templateUrl: './rodape.html',
  styleUrl: './rodape.css',
})
export class Rodape {
  protected readonly whatsapp = `https://wa.me/${WHATSAPP_NUMERO}`;
}
