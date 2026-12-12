import { Component } from '@angular/core';
import { WHATSAPP_NUMERO } from '../../utils/pedido';
import { SeloHorario } from '../selo-horario/selo-horario';

@Component({
  selector: 'app-rodape',
  imports: [SeloHorario],
  templateUrl: './rodape.html',
  styleUrl: './rodape.css',
})
export class Rodape {
  protected readonly whatsapp = `https://wa.me/${WHATSAPP_NUMERO}`;
}
