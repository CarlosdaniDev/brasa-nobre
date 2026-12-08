import { DOCUMENT } from '@angular/common';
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
import { CarrinhoService } from '../../services/carrinho.service';
import { descreverEscolhas, precoDoItem } from '../../utils/personalizacao';
import {
  DadosCliente,
  FormaEntrega,
  FormaPagamento,
  TAXA_ENTREGA,
  formatarPreco,
  linkWhatsApp,
  montarMensagem,
} from '../../utils/pedido';

@Component({
  selector: 'app-carrinho',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './carrinho.html',
  styleUrl: './carrinho.css',
})
export class Carrinho {
  protected readonly carrinho = inject(CarrinhoService);
  private readonly documento = inject(DOCUMENT);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly painel = viewChild<ElementRef<HTMLElement>>('painel');

  protected readonly formatar = formatarPreco;
  protected readonly taxaEntrega = TAXA_ENTREGA;
  protected readonly descrever = descreverEscolhas;
  protected readonly precoDoItem = precoDoItem;
  protected readonly enviado = signal(false);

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

  private readonly valores = toSignal(this.formulario.valueChanges, {
    initialValue: this.formulario.getRawValue(),
  });
  protected readonly ehEntrega = computed(() => this.valores().entrega === 'entrega');
  protected readonly valoresPagamento = computed(() => this.valores().pagamento);
  protected readonly ehDinheiro = computed(() => this.valores().pagamento === 'dinheiro');
  protected readonly taxa = computed(() => (this.ehEntrega() ? TAXA_ENTREGA : 0));
  protected readonly total = computed(() => this.carrinho.subtotal() + this.taxa());

  constructor() {
    // Rua, número e bairro só são obrigatórios quando o pedido é para entrega.
    this.formulario.controls.entrega.valueChanges.subscribe((entrega) => {
      const { endereco, numero, bairro } = this.formulario.controls;
      for (const campo of [endereco, numero, bairro]) {
        campo.setValidators(entrega === 'entrega' ? Validators.required : null);
        campo.updateValueAndValidity();
      }
    });

    // Trava a rolagem da página e coloca o foco no painel quando ele abre.
    effect(() => {
      const aberto = this.carrinho.aberto();
      this.documento.body.classList.toggle('travado', aberto);
      if (aberto) {
        setTimeout(() => this.painel()?.nativeElement.focus(), 50);
      } else {
        this.enviado.set(false);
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

  protected enviar(): void {
    if (this.formulario.invalid || this.carrinho.itens().length === 0) {
      this.formulario.markAllAsTouched();
      // Leva a pessoa direto para o primeiro campo que precisa ser corrigido.
      this.painel()
        ?.nativeElement.querySelector<HTMLElement>('input.ng-invalid, textarea.ng-invalid')
        ?.focus();
      return;
    }
    const cliente: DadosCliente = this.formulario.getRawValue();
    const mensagem = montarMensagem(this.carrinho.itens(), cliente);
    window.open(linkWhatsApp(mensagem), '_blank', 'noopener');
    this.enviado.set(true);
  }

  protected novoPedido(): void {
    this.carrinho.limpar();
    this.formulario.reset();
    this.carrinho.fechar();
  }
}
