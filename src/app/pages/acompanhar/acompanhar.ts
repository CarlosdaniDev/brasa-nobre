import { Component, DestroyRef, computed, effect, inject, input, signal } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { PedidosService } from '../../services/pedidos.service';
import {
  PedidoAcompanhado,
  formatarCodigo,
  fraseDoStatus,
  linhaDoTempo,
  nomeDoStatus,
  pedidoTerminou,
} from '../../utils/acompanhamento';
import { WHATSAPP_NUMERO, formatarPreco } from '../../utils/pedido';

/** Se a conexão ao vivo cair, confere o pedido de novo a cada 45 segundos. */
const CONFERIR_A_CADA_MS = 45_000;

type Carregamento = 'carregando' | 'pronto' | 'nao-achou' | 'erro';

@Component({
  selector: 'app-acompanhar',
  imports: [RouterLink],
  templateUrl: './acompanhar.html',
  styleUrl: './acompanhar.css',
})
export class Acompanhar {
  /** Vem do endereço "/pedido/:id". */
  readonly id = input.required<string>();

  private readonly pedidos = inject(PedidosService);
  private readonly titulo = inject(Title);

  protected readonly formatar = formatarPreco;
  protected readonly disponivel = this.pedidos.disponivel;
  protected readonly estado = signal<Carregamento>('carregando');
  protected readonly pedido = signal<PedidoAcompanhado | null>(null);

  protected readonly codigo = computed(() => {
    const pedido = this.pedido();
    return pedido ? formatarCodigo(pedido.codigo) : '';
  });
  protected readonly passos = computed(() => {
    const pedido = this.pedido();
    return pedido ? linhaDoTempo(pedido) : [];
  });
  protected readonly cancelado = computed(() => this.pedido()?.status === 'cancelado');
  protected readonly nomeStatus = computed(() => {
    const pedido = this.pedido();
    return pedido ? nomeDoStatus(pedido.status, pedido.entrega) : '';
  });
  protected readonly frase = computed(() => {
    const pedido = this.pedido();
    return pedido ? fraseDoStatus(pedido.status, pedido.entrega) : '';
  });
  protected readonly linkAjuda = computed(
    () =>
      `https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(
        `Oi! Tenho uma dúvida sobre o pedido ${this.codigo()}.`,
      )}`,
  );

  constructor() {
    // Página de cada cliente: não aparece no Google.
    const meta = inject(Meta);
    meta.updateTag({ name: 'robots', content: 'noindex' });
    inject(DestroyRef).onDestroy(() => meta.removeTag('name="robots"'));

    effect((aoLimpar) => {
      const id = this.id();
      if (!this.disponivel) {
        this.estado.set('erro');
        return;
      }
      this.carregar(id);
      const pararDeOuvir = this.pedidos.ouvir(id, (mudanca) => {
        this.pedido.update((p) => (p ? { ...p, ...mudanca } : p));
      });
      const relogio = setInterval(() => {
        const atual = this.pedido();
        if (document.visibilityState === 'visible' && atual && !pedidoTerminou(atual.status)) {
          this.carregar(id);
        }
      }, CONFERIR_A_CADA_MS);
      aoLimpar(() => {
        pararDeOuvir();
        clearInterval(relogio);
      });
    });

    // Título da aba mostra o passo atual, ex: "#0042 · Em preparo".
    effect(() => {
      const pedido = this.pedido();
      this.titulo.setTitle(
        pedido
          ? `${this.codigo()} · ${this.nomeStatus()} · Brasa Nobre`
          : 'Seu pedido · Brasa Nobre',
      );
      // Pedido terminado não precisa mais de atalho no topo do site.
      if (pedido && pedidoTerminou(pedido.status)) this.pedidos.esquecer(pedido.id);
    });
  }

  private async carregar(id: string): Promise<void> {
    try {
      const pedido = await this.pedidos.buscar(id);
      this.pedido.set(pedido);
      this.estado.set(pedido ? 'pronto' : 'nao-achou');
    } catch {
      // Se já mostrava o pedido, mantém na tela e tenta de novo depois.
      if (!this.pedido()) this.estado.set('erro');
    }
  }
}
