import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { statusDaLoja } from '../utils/horario';

/** Guarda a hora atual e atualiza a cada 30 segundos, para o selo virar sozinho às 18h e 23h30. */
@Injectable({ providedIn: 'root' })
export class HorarioService {
  private readonly agora = signal(new Date());
  readonly status = computed(() => statusDaLoja(this.agora()));

  constructor() {
    const relogio = setInterval(() => this.agora.set(new Date()), 30_000);
    inject(DestroyRef).onDestroy(() => clearInterval(relogio));
  }
}
