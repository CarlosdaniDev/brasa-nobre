import { Injectable, computed, effect, signal } from '@angular/core';
import { CARDAPIO } from '../data/cardapio';
import { Escolhas, ItemCarrinho, Produto } from '../models/produto';
import { calcularSubtotal } from '../utils/pedido';
import { chaveDoItem, escolhasPadrao, normalizarEscolhas } from '../utils/personalizacao';

const CHAVE_STORAGE = 'brasa-nobre:carrinho';
const CHAVE_ULTIMO = 'brasa-nobre:ultimo-pedido';

/** Formato salvo no navegador: só o id do produto, a quantidade e as escolhas. */
interface ItemSalvo {
  id: string;
  quantidade: number;
  escolhas?: Escolhas;
}

@Injectable({ providedIn: 'root' })
export class CarrinhoService {
  readonly itens = signal<ItemCarrinho[]>(this.carregar(CHAVE_STORAGE));
  /** O último pedido enviado pelo WhatsApp, para o botão "Pedir de novo". */
  readonly ultimoPedido = signal<ItemCarrinho[]>(this.carregar(CHAVE_ULTIMO));
  readonly aberto = signal(false);
  readonly ultimoAdicionado = signal<Produto | null>(null);

  readonly quantidadeTotal = computed(() =>
    this.itens().reduce((soma, item) => soma + item.quantidade, 0),
  );
  readonly subtotal = computed(() => calcularSubtotal(this.itens()));

  constructor() {
    // Salva o carrinho no navegador sempre que ele mudar.
    effect(() => {
      this.salvar(CHAVE_STORAGE, this.itens());
    });
  }

  /** Quantos desse produto estão no pedido, somando todas as versões personalizadas. */
  quantidadeDe(id: string): number {
    return this.itens()
      .filter((i) => i.produto.id === id)
      .reduce((soma, i) => soma + i.quantidade, 0);
  }

  /** Sem escolhas = versão padrão (botão "+" do card). Mesmas escolhas somam na mesma linha. */
  adicionar(produto: Produto, escolhas: Escolhas = escolhasPadrao(produto)): void {
    const normalizadas = normalizarEscolhas(produto, escolhas);
    const chave = chaveDoItem(produto, normalizadas);
    this.itens.update((itens) => {
      if (itens.some((i) => i.chave === chave)) {
        return itens.map((i) => (i.chave === chave ? { ...i, quantidade: i.quantidade + 1 } : i));
      }
      return [...itens, { chave, produto, escolhas: normalizadas, quantidade: 1 }];
    });
    this.ultimoAdicionado.set(produto);
  }

  alterarQuantidade(chave: string, delta: number): void {
    this.itens.update((itens) =>
      itens
        .map((i) => (i.chave === chave ? { ...i, quantidade: i.quantidade + delta } : i))
        .filter((i) => i.quantidade > 0),
    );
  }

  /**
   * Tira uma unidade do produto direto do cardápio.
   * Se ele estiver no pedido em versões diferentes, mexe na última que foi adicionada.
   */
  tirarUm(id: string): void {
    const ultimo = [...this.itens()].reverse().find((i) => i.produto.id === id);
    if (ultimo) this.alterarQuantidade(ultimo.chave, -1);
  }

  remover(chave: string): void {
    this.itens.update((itens) => itens.filter((i) => i.chave !== chave));
  }

  limpar(): void {
    this.itens.set([]);
  }

  /** Chamado quando o pedido vai para o WhatsApp: guarda uma cópia para repetir depois. */
  guardarComoUltimo(): void {
    this.ultimoPedido.set(this.itens());
    this.salvar(CHAVE_ULTIMO, this.itens());
  }

  /** Coloca no carrinho os mesmos itens do último pedido. */
  pedirDeNovo(): void {
    this.itens.set(this.ultimoPedido());
  }

  abrir(): void {
    this.aberto.set(true);
  }

  fechar(): void {
    this.aberto.set(false);
  }

  private salvar(chave: string, itens: ItemCarrinho[]): void {
    const resumo: ItemSalvo[] = itens.map((i) => ({
      id: i.produto.id,
      quantidade: i.quantidade,
      escolhas: i.escolhas,
    }));
    try {
      localStorage.setItem(chave, JSON.stringify(resumo));
    } catch {
      // Sem localStorage (ex: aba anônima): o carrinho só não fica salvo.
    }
  }

  private carregar(chave: string): ItemCarrinho[] {
    try {
      const salvo = JSON.parse(localStorage.getItem(chave) ?? '[]') as ItemSalvo[];
      return salvo.flatMap(({ id, quantidade, escolhas }) => {
        const produto = CARDAPIO.find((p) => p.id === id);
        if (!produto || !(quantidade > 0)) return [];
        // Pedido salvo antes da personalização existir não tem "escolhas": usa o padrão.
        const normalizadas = normalizarEscolhas(
          produto,
          escolhas?.adicionais ? escolhas : escolhasPadrao(produto),
        );
        return [
          {
            chave: chaveDoItem(produto, normalizadas),
            produto,
            escolhas: normalizadas,
            quantidade,
          },
        ];
      });
    } catch {
      return [];
    }
  }
}
