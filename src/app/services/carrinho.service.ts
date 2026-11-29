import { Injectable, computed, effect, signal } from '@angular/core';
import { CARDAPIO } from '../data/cardapio';
import { ItemCarrinho, Produto } from '../models/produto';
import { calcularSubtotal } from '../utils/pedido';

const CHAVE_STORAGE = 'brasa-nobre:carrinho';

@Injectable({ providedIn: 'root' })
export class CarrinhoService {
  readonly itens = signal<ItemCarrinho[]>(this.carregar());
  readonly aberto = signal(false);
  readonly ultimoAdicionado = signal<Produto | null>(null);

  readonly quantidadeTotal = computed(() =>
    this.itens().reduce((soma, item) => soma + item.quantidade, 0),
  );
  readonly subtotal = computed(() => calcularSubtotal(this.itens()));

  constructor() {
    // Salva o carrinho no navegador sempre que ele mudar.
    effect(() => {
      const resumo = this.itens().map((i) => ({ id: i.produto.id, quantidade: i.quantidade }));
      try {
        localStorage.setItem(CHAVE_STORAGE, JSON.stringify(resumo));
      } catch {
        // Sem localStorage (ex: aba anônima): o carrinho só não fica salvo.
      }
    });
  }

  quantidadeDe(id: string): number {
    return this.itens().find((i) => i.produto.id === id)?.quantidade ?? 0;
  }

  adicionar(produto: Produto): void {
    this.itens.update((itens) => {
      const existente = itens.find((i) => i.produto.id === produto.id);
      if (existente) {
        return itens.map((i) =>
          i.produto.id === produto.id ? { ...i, quantidade: i.quantidade + 1 } : i,
        );
      }
      return [...itens, { produto, quantidade: 1 }];
    });
    this.ultimoAdicionado.set(produto);
  }

  alterarQuantidade(id: string, delta: number): void {
    this.itens.update((itens) =>
      itens
        .map((i) => (i.produto.id === id ? { ...i, quantidade: i.quantidade + delta } : i))
        .filter((i) => i.quantidade > 0),
    );
  }

  remover(id: string): void {
    this.itens.update((itens) => itens.filter((i) => i.produto.id !== id));
  }

  limpar(): void {
    this.itens.set([]);
  }

  abrir(): void {
    this.aberto.set(true);
  }

  fechar(): void {
    this.aberto.set(false);
  }

  private carregar(): ItemCarrinho[] {
    try {
      const salvo = JSON.parse(localStorage.getItem(CHAVE_STORAGE) ?? '[]') as {
        id: string;
        quantidade: number;
      }[];
      return salvo.flatMap(({ id, quantidade }) => {
        const produto = CARDAPIO.find((p) => p.id === id);
        return produto && quantidade > 0 ? [{ produto, quantidade }] : [];
      });
    } catch {
      return [];
    }
  }
}
