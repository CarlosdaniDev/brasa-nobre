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
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, distinctUntilChanged, filter, map, of, switchMap, tap } from 'rxjs';
import { CarrinhoService } from '../../services/carrinho.service';
import { CepService } from '../../services/cep.service';
import { formatarCep, limparCep, textoEndereco } from '../../utils/cep';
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
  protected readonly descrever = descreverEscolhas;
  protected readonly precoDoItem = precoDoItem;
  protected readonly enviado = signal(false);
  private readonly cepService = inject(CepService);
  /** Situação da busca do CEP, mostrada embaixo do campo. */
  protected readonly statusCep = signal<'parado' | 'buscando' | 'achou' | 'nao-achou' | 'falhou'>(
    'parado',
  );

  protected readonly formulario = this.fb.group({
    nome: ['', [Validators.required, Validators.minLength(2)]],
    entrega: ['entrega' as FormaEntrega],
    cep: [''],
    endereco: ['', Validators.required],
    numero: ['', Validators.required],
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
    // Endereço e número só são obrigatórios quando o pedido é para entrega.
    this.formulario.controls.entrega.valueChanges.subscribe((entrega) => {
      for (const campo of [this.formulario.controls.endereco, this.formulario.controls.numero]) {
        campo.setValidators(entrega === 'entrega' ? Validators.required : null);
        campo.updateValueAndValidity();
      }
    });

    // Busca o endereço quando o CEP fica completo (8 números).
    // switchMap cancela a busca anterior se a pessoa mudar o CEP no meio do caminho.
    this.formulario.controls.cep.valueChanges
      .pipe(
        map(limparCep),
        distinctUntilChanged(),
        tap((cep) => {
          if (cep.length < 8) this.statusCep.set('parado');
        }),
        filter((cep) => cep.length === 8),
        tap(() => this.statusCep.set('buscando')),
        switchMap((cep) => this.cepService.buscar(cep).pipe(catchError(() => of(undefined)))),
        takeUntilDestroyed(),
      )
      .subscribe((endereco) => {
        if (endereco === undefined) {
          this.statusCep.set('falhou');
        } else if (endereco === null) {
          this.statusCep.set('nao-achou');
        } else {
          this.statusCep.set('achou');
          this.formulario.controls.endereco.setValue(textoEndereco(endereco));
          // Falta só o número: o cursor já vai para lá.
          this.painel()
            ?.nativeElement.querySelector<HTMLElement>('[formControlName="numero"]')
            ?.focus();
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

  /** Máscara do CEP: coloca o traço enquanto a pessoa digita. */
  protected aoDigitarCep(): void {
    const campo = this.formulario.controls.cep;
    const formatado = formatarCep(campo.value);
    if (formatado !== campo.value) campo.setValue(formatado);
  }

  protected campoInvalido(nome: 'nome' | 'endereco' | 'numero'): boolean {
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
    this.statusCep.set('parado');
    this.carrinho.fechar();
  }
}
