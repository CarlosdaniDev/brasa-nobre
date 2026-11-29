import { Component } from '@angular/core';
import { RevelarDirective } from '../../directives/revelar.directive';

@Component({
  selector: 'app-nossa-brasa',
  imports: [RevelarDirective],
  templateUrl: './nossa-brasa.html',
  styleUrl: './nossa-brasa.css',
})
export class NossaBrasa {
  protected readonly passos = [
    {
      titulo: 'Blend moído todo dia',
      texto: 'Acém, costela e peito na proporção certa para ficar suculento.',
    },
    {
      titulo: 'Brasa de lenha',
      texto: 'A crosta e o aroma defumado que a chapa comum não entrega.',
    },
    { titulo: 'Brioche assado na casa', texto: 'Macio por dentro, selado na manteiga por fora.' },
  ];
}
