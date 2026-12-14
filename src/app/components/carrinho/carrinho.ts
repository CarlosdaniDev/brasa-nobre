import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import {
  Component,
  ElementRef,
  HostListener,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CARDAPIO } from '../../data/cardapio';
import { CarrinhoService } from '../../services/carrinho.service';
import { HorarioService } from '../../services/horario.service';
import { PedidoCriado, PedidosService } from '../../services/pedidos.service';
import { formatarCodigo, paraRegistro } from '../../utils/acompanhamento';
import { esquecerCliente, lerCliente, salvarCliente } from '../../utils/memoria';
import { descreverEscolhas, precoDoItem } from '../../utils/personalizacao';
import {
  DadosCliente,
  FormaEntrega,
  FormaPagamento,
  TAXA_ENTREGA,
  formatarPreco,
  linkWhatsApp,
  montarMensagem,
  sugestoesDeTroco,
  valorDoTroco,
} from '../../utils/pedido';
import { acompanhamentoSugerido, bebidaSugerida } from '../../utils/sugestoes';

/** Em que passo o painel está: montando o pedido, revisando a mensagem ou já enviado. */
type Etapa = 'pedido' | 'revisao' | 'enviado';

/** Uma linha da mensagem do WhatsApp, já sem os * e _ que o WhatsApp usa para negrito e itálico. */
interface LinhaMensagem {
  texto: string;
  negrito: boolean;
  italico: boolean;
}

@Component({
  selector: 'app-carrinho',
  imports: [ReactiveFormsModule, RouterLink, NgTemplateOutlet],
  templateUrl: './carrinho.html',
  styleUrl: './carrinho.css',
})
export class Carrinho {
  protected readonly carrinho = inject(CarrinhoService);
  protected readonly pedidos = inject(PedidosService);
  private readonly documento = inject(DOCUMENT);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly painel = viewChild<ElementRef<HTMLElement>>('painel');

  protected readonly formatar = formatarPreco;
  protected readonly taxaEntrega = TAXA_ENTREGA;
  protected readonly descrever = descreverEscolhas;
  protected readonly precoDoItem = precoDoItem;
  protected readonly loja = inject(HorarioService).status;
  protected readonly etapa = signal<Etapa>('pedido');
  /** Pede uma confirmação antes de esvaziar, para ninguém apagar o pedido sem querer. */
  protected readonly confirmandoEsvaziar = signal(false);
  /** Salvando o pedido no banco antes de abrir o WhatsApp. */
  protected readonly enviando = signal(false);
  /** Número e id do pedido salvo, para o botão "Acompanhar pedido". */
  protected readonly pedidoSalvo = signal<PedidoCriado | null>(null);
  /** Link do WhatsApp já montado, caso o navegador bloqueie a aba nova. */
  protected readonly linkEnviado = signal('');
  protected readonly codigo = formatarCodigo;
  protected readonly iconeWhatsApp =
    'M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z';

  protected readonly formulario = this.fb.group({
    nome: ['', [Validators.required, Validators.minLength(2)]],
    entrega: ['entrega' as FormaEntrega],
    endereco: ['', Validators.required],
    numero: ['', Validators.required],
    bairro: ['', Validators.required],
    pagamento: ['pix' as FormaPagamento],
    troco: [''],
    observacao: [''],
  });
  /** "Lembrar meus dados neste aparelho". Fica fora do formulário porque não vai na mensagem. */
  protected readonly lembrar = this.fb.control(true);

  private readonly valores = toSignal(this.formulario.valueChanges, {
    initialValue: this.formulario.getRawValue(),
  });
  protected readonly ehEntrega = computed(() => this.valores().entrega === 'entrega');
  protected readonly valoresPagamento = computed(() => this.valores().pagamento);
  protected readonly ehDinheiro = computed(() => this.valores().pagamento === 'dinheiro');
  protected readonly taxa = computed(() => (this.ehEntrega() ? TAXA_ENTREGA : 0));
  protected readonly total = computed(() => this.carrinho.subtotal() + this.taxa());

  protected readonly opcoesTroco = computed(() => sugestoesDeTroco(this.total()));
  /** Troco pedido para um valor menor que o total (ex: troco para 40 num pedido de 51). */
  protected readonly trocoBaixo = computed(() => {
    if (!this.ehDinheiro()) return false;
    const troco = valorDoTroco(this.valores().troco ?? '');
    return troco !== null && troco < this.total();
  });

  /** Primeiro oferece batata; se já tem batata (ou combo), oferece uma bebida. */
  protected readonly sugestao = computed(() => {
    const itens = this.carrinho.itens();
    const batata = acompanhamentoSugerido(itens, CARDAPIO);
    if (batata) return { produto: batata, frase: 'Que tal uma batata?' };
    const bebida = bebidaSugerida(itens, CARDAPIO);
    return bebida ? { produto: bebida, frase: 'Vai uma bebida gelada?' } : null;
  });

  /** Resumo curto do último pedido, ex: "2x Smash Nobre, 1x Fritas da Casa". */
  protected readonly resumoUltimo = computed(() =>
    this.carrinho
      .ultimoPedido()
      .map((i) => `${i.quantidade}x ${i.produto.nome}`)
      .join(', '),
  );

  private readonly mensagem = computed(() => {
    this.valores(); // recalcula quando o formulário muda
    return montarMensagem(this.carrinho.itens(), this.formulario.getRawValue());
  });
  protected readonly linhasMensagem = computed<LinhaMensagem[]>(() =>
    this.mensagem()
      .split('\n')
      .map((linha) => {
        const limpa = linha.trim();
        const negrito = /^\*.+\*$/.test(limpa);
        const italico = /^_.+_$/.test(limpa);
        return { texto: negrito || italico ? limpa.slice(1, -1) : linha, negrito, italico };
      }),
  );

  constructor() {
    // Quem já pediu antes encontra nome e endereço preenchidos.
    const salvo = lerCliente();
    if (salvo) this.formulario.patchValue(salvo);
    this.ajustarEndereco(this.formulario.controls.entrega.value);

    // Rua, número e bairro só são obrigatórios quando o pedido é para entrega.
    this.formulario.controls.entrega.valueChanges.subscribe((entrega) =>
      this.ajustarEndereco(entrega),
    );

    // Trava a rolagem da página e coloca o foco no painel quando ele abre.
    effect(() => {
      const aberto = this.carrinho.aberto();
      this.documento.body.classList.toggle('travado', aberto);
      if (aberto) {
        setTimeout(() => this.painel()?.nativeElement.focus(), 50);
      } else {
        this.etapa.set('pedido');
      }
    });
  }

  @HostListener('document:keydown.escape')
  aoApertarEsc(): void {
    if (this.carrinho.aberto()) this.carrinho.fechar();
  }

  protected campoInvalido(nome: 'nome' | 'endereco' | 'numero' | 'bairro'): boolean {
    const campo = this.formulario.controls[nome];
    return campo.invalid && campo.touched;
  }

  protected escolherTroco(valor: number | null): void {
    this.formulario.controls.troco.setValue(valor === null ? '' : String(valor));
  }

  /** Primeiro clique: confere o formulário e mostra a mensagem para a pessoa revisar. */
  protected revisar(): void {
    if (!this.loja().aceitaPedidos) return;
    if (this.formulario.invalid || this.trocoBaixo() || this.carrinho.itens().length === 0) {
      this.formulario.markAllAsTouched();
      // Leva a pessoa direto para o primeiro campo que precisa ser corrigido.
      this.painel()
        ?.nativeElement.querySelector<HTMLElement>(
          'input.ng-invalid, textarea.ng-invalid, input[aria-invalid="true"]',
        )
        ?.focus();
      return;
    }
    this.etapa.set('revisao');
    this.focarPainel();
  }

  protected esvaziar(): void {
    this.carrinho.limpar();
    this.confirmandoEsvaziar.set(false);
  }

  protected editar(): void {
    this.etapa.set('pedido');
    this.focarPainel();
  }

  /**
   * Segundo clique: salva o pedido (para o cliente acompanhar) e abre o WhatsApp com a mensagem.
   * Se o banco não responder, o pedido segue só pelo WhatsApp, como antes.
   */
  protected async confirmar(): Promise<void> {
    // Fora do horário de pedidos (o relógio pode virar enquanto a pessoa revisa).
    if (!this.loja().aceitaPedidos || this.enviando()) return;
    const cliente: DadosCliente = this.formulario.getRawValue();
    const itens = this.carrinho.itens();
    if (this.lembrar.value) salvarCliente(cliente);
    else esquecerCliente();

    let salvo: PedidoCriado | null = null;
    let aba: Window | null = null;
    if (this.pedidos.disponivel) {
      // A aba precisa abrir já no clique, senão o navegador bloqueia. O endereço entra depois.
      aba = window.open('', '_blank');
      this.enviando.set(true);
      try {
        salvo = await this.pedidos.criar(paraRegistro(itens, cliente));
      } catch {
        salvo = null;
      }
      this.enviando.set(false);
    }

    const acompanhamento = salvo
      ? { codigo: formatarCodigo(salvo.codigo), link: this.linkAcompanhar(salvo.id) }
      : undefined;
    const link = linkWhatsApp(montarMensagem(itens, cliente, acompanhamento));
    if (aba) {
      aba.opener = null;
      aba.location.href = link;
    } else {
      window.open(link, '_blank', 'noopener');
    }

    if (salvo) this.pedidos.lembrar(salvo);
    this.pedidoSalvo.set(salvo);
    this.linkEnviado.set(link);
    this.carrinho.guardarComoUltimo();
    this.etapa.set('enviado');
  }

  /** Endereço completo da página de acompanhamento, ex: https://.../brasa-nobre/pedido/<id>. */
  private linkAcompanhar(id: string): string {
    return new URL(`pedido/${id}`, this.documento.baseURI).href;
  }

  protected novoPedido(): void {
    this.carrinho.limpar();
    this.pedidoSalvo.set(null);
    // Troco e observação são de cada pedido; nome e endereço continuam se a pessoa pediu para lembrar.
    this.formulario.patchValue({ troco: '', observacao: '' });
    if (!this.lembrar.value) this.formulario.reset();
    this.formulario.markAsUntouched();
    this.carrinho.fechar();
  }

  protected pedirDeNovo(): void {
    this.carrinho.pedirDeNovo();
    this.focarPainel();
  }

  private ajustarEndereco(entrega: FormaEntrega): void {
    const { endereco, numero, bairro } = this.formulario.controls;
    for (const campo of [endereco, numero, bairro]) {
      campo.setValidators(entrega === 'entrega' ? Validators.required : null);
      campo.updateValueAndValidity({ emitEvent: false });
    }
  }

  private focarPainel(): void {
    const painel = this.painel()?.nativeElement;
    painel?.focus();
    const rolagem = painel?.querySelector('.rolagem');
    if (rolagem) rolagem.scrollTop = 0;
  }
}
