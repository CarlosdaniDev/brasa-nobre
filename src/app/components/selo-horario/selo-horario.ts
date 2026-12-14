import { Component, inject } from '@angular/core';
import { HorarioService } from '../../services/horario.service';

@Component({
  selector: 'app-selo-horario',
  template: `
    <span
      class="selo"
      [class.aberto]="status().aberto"
      [class.pedidos]="status().aceitaPedidos && !status().aberto"
    >
      <i aria-hidden="true"></i>{{ status().texto }}
    </span>
  `,
  styles: `
    .selo {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 6px 12px;
      border-radius: 999px;
      border: 1px solid var(--linha-forte);
      background: rgba(18, 14, 11, 0.7);
      font-size: 13px;
      color: var(--suave);
      white-space: nowrap;
    }
    i {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #8a7d72;
    }
    .aberto {
      color: var(--texto);
    }
    .pedidos {
      color: var(--texto);
    }
    .pedidos i {
      background: #f2c46b;
      box-shadow: 0 0 0 4px rgba(242, 196, 107, 0.18);
    }
    .aberto i {
      background: #3ccf6e;
      box-shadow: 0 0 0 4px rgba(60, 207, 110, 0.18);
    }
  `,
})
export class SeloHorario {
  protected readonly status = inject(HorarioService).status;
}
