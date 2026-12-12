export type Categoria = 'burgers' | 'combos' | 'acompanhamentos' | 'bebidas';
export type PontoCarne = 'mal' | 'ponto' | 'bem';

export interface Produto {
  id: string;
  nome: string;
  descricao: string;
  preco: number;
  categoria: Categoria;
  imagem: string;
  /** Lista curta mostrada na página de detalhes do produto. */
  ingredientes: string[];
  destaque?: string;
  /** Se existe, o item aceita adicionais. "ponto" diz se dá para escolher o ponto da carne. */
  personalizacao?: { ponto: boolean };
}

export interface Adicional {
  id: string;
  nome: string;
  preco: number;
}

/** O que a pessoa escolheu ao personalizar. Item sem personalização usa o padrão. */
export interface Escolhas {
  ponto?: PontoCarne;
  /** ids dos adicionais, sempre em ordem alfabética (para comparar fácil). */
  adicionais: string[];
}

export interface ItemCarrinho {
  /**
   * Identifica a linha do carrinho: mesmo lanche com escolhas diferentes vira linha separada.
   * Ex: "smash-nobre|mal|bacon,cheddar".
   */
  chave: string;
  produto: Produto;
  escolhas: Escolhas;
  quantidade: number;
}
