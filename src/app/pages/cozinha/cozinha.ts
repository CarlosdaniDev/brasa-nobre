import { Component, DestroyRef, computed, effect, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Meta, Title } from '@angular/platform-browser';
import { PedidosService } from '../../services/pedidos.service';
import {
  PedidoCozinha,
  StatusPedido,
  acaoDaCozinha,
  formatarCodigo,
  formatarHora,
  nomeDoStatus,
  pedidoTerminou,
  proximoStatus,
} from '../../utils/acompanhamento';
import { formatarPreco } from '../../utils/pedido';

/** Mesmo com a conexão ao vivo, confere a lista a cada 30 segundos (caso ela caia). */
const CONFERIR_A_CADA_MS = 30_000;
/** Quanto tempo um pedido novo fica destacado. */
const DESTAQUE_MS = 2 * 60 * 1000;

const NOMES_PAGAMENTO = { pix: 'Pix', cartao: 'Cartão', dinheiro: 'Dinheiro' } as const;

interface Coluna {
  status: StatusPedido;
  titulo: string;
  pedidos: PedidoCozinha[];
}

/**
 * Painel da cozinha: a equipe entra com e-mail e senha, vê os pedidos do dia
 * e avança cada um (recebido → em preparo → saiu → entregue).
 */
@Component({
  selector: 'app-cozinha',
  imports: [ReactiveFormsModule],
  templateUrl: './cozinha.html',
  styleUrl: './cozinha.css',
})
export class Cozinha {
  private readonly api = inject(PedidosService);
  private readonly titulo = inject(Title);

  protected readonly disponivel = this.api.disponivel;
  protected readonly usuario = this.api.usuario;
  protected readonly verificando = signal(true);
  protected readonly entrando = signal(false);
  protected readonly erroLogin = signal('');
  protected readonly semPermissao = signal(false);
  protected readonly erroLista = signal(false);
  protected readonly pedidos = signal<PedidoCozinha[]>([]);
  /** Pedido com o "Cancelar?" aberto, esperando confirmação. */
  protected readonly cancelando = signal<string | null>(null);
  /** Pedidos com o botão apertado, esperando o banco responder. */
  protected readonly mudando = signal<Set<string>>(new Set());
  /** Quando cada pedido apareceu pela primeira vez nesta tela (para destacar os novos). */
  private readonly vistoEm = new Map<string, number>();
  private primeiraCarga = true;
  protected readonly agora = signal(Date.now());

  protected readonly formatar = formatarPreco;
  protected readonly codigo = formatarCodigo;
  protected readonly hora = formatarHora;
  protected readonly acao = acaoDaCozinha;
  protected readonly nomeStatus = nomeDoStatus;
  protected readonly pagamento = NOMES_PAGAMENTO;

  protected readonly login = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email]],
    senha: ['', Validators.required],
  });

  protected readonly colunas = computed<Coluna[]>(() => {
    const lista = this.pedidos();
    const de = (status: StatusPedido) => lista.filter((p) => p.status === status);
    return [
      { status: 'recebido', titulo: 'Novos', pedidos: de('recebido') },
      { status: 'preparo', titulo: 'Em preparo', pedidos: de('preparo') },
      { status: 'saiu', titulo: 'Saiu / pronto', pedidos: de('saiu') },
    ];
  });
  protected readonly finalizados = computed(() =>
    this.pedidos()
      .filter((p) => pedidoTerminou(p.status))
      .reverse(),
  );
  protected readonly novos = computed(() => this.colunas()[0].pedidos.length);

  constructor() {
    const meta = inject(Meta);
    meta.updateTag({ name: 'robots', content: 'noindex' });
    const destruir = inject(DestroyRef);
    destruir.onDestroy(() => meta.removeTag('name="robots"'));

    if (!this.disponivel) {
      this.verificando.set(false);
      return;
    }
    this.api.verificarSessao().finally(() => this.verificando.set(false));

    // Logou: carrega a lista e passa a ouvir os pedidos ao vivo. Saiu: para tudo.
    effect((aoLimpar) => {
      if (!this.usuario()) {
        this.pedidos.set([]);
        return;
      }
      this.recarregar();
      const parar = this.api.ouvirCozinha(() => this.recarregar());
      const relogio = setInterval(() => {
        this.agora.set(Date.now());
        this.recarregar();
      }, CONFERIR_A_CADA_MS);
      aoLimpar(() => {
        parar();
        clearInterval(relogio);
      });
    });

    // A aba mostra quantos pedidos novos estão esperando, ex: "(2) Cozinha".
    effect(() => {
      const novos = this.novos();
      this.titulo.setTitle(`${novos ? `(${novos}) ` : ''}Cozinha · Brasa Nobre`);
    });
  }

  protected async entrar(): Promise<void> {
    if (this.login.invalid) {
      this.login.markAllAsTouched();
      return;
    }
    this.entrando.set(true);
    this.erroLogin.set('');
    try {
      const { email, senha } = this.login.getRawValue();
      await this.api.entrar(email, senha);
      this.login.reset();
    } catch {
      this.erroLogin.set('E-mail ou senha errados.');
    } finally {
      this.entrando.set(false);
    }
  }

  protected sair(): void {
    this.api.sair();
  }

  protected ehNovo(pedido: PedidoCozinha): boolean {
    const visto = this.vistoEm.get(pedido.id);
    return (
      pedido.status === 'recebido' && visto !== undefined && this.agora() - visto < DESTAQUE_MS
    );
  }

  protected minutosDesde(iso: string): number {
    return Math.max(0, Math.floor((this.agora() - new Date(iso).getTime()) / 60_000));
  }

  protected async avancar(pedido: PedidoCozinha): Promise<void> {
    const proximo = proximoStatus(pedido.status);
    if (proximo) await this.mudar(pedido, proximo);
  }

  protected async cancelar(pedido: PedidoCozinha): Promise<void> {
    this.cancelando.set(null);
    await this.mudar(pedido, 'cancelado');
  }

  private async mudar(pedido: PedidoCozinha, status: StatusPedido): Promise<void> {
    this.mudando.update((s) => new Set(s).add(pedido.id));
    try {
      await this.api.mudarStatus(pedido.id, status);
      // Atualiza na hora, sem esperar a lista voltar do banco.
      this.pedidos.update((lista) => lista.map((p) => (p.id === pedido.id ? { ...p, status } : p)));
    } catch {
      this.erroLista.set(true);
    } finally {
      this.mudando.update((s) => {
        const novo = new Set(s);
        novo.delete(pedido.id);
        return novo;
      });
    }
  }

  private async recarregar(): Promise<void> {
    try {
      const lista = await this.api.pedidosDoDia();
      const agora = Date.now();
      for (const p of lista) {
        // Na primeira carga nada é "novo"; depois, tudo que chega é destacado.
        if (!this.vistoEm.has(p.id)) this.vistoEm.set(p.id, this.primeiraCarga ? 0 : agora);
      }
      this.primeiraCarga = false;
      this.agora.set(agora);
      this.pedidos.set(lista);
      this.erroLista.set(false);
      this.semPermissao.set(lista.length === 0 && !(await this.api.ehEquipe()));
    } catch {
      this.erroLista.set(true);
    }
  }
}
