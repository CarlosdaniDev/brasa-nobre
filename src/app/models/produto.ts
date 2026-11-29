export type Categoria = 'burgers' | 'combos' | 'acompanhamentos';

export interface Produto {
  id: string;
  nome: string;
  descricao: string;
  preco: number;
  categoria: Categoria;
  imagem: string;
  destaque?: string;
}

export interface ItemCarrinho {
  produto: Produto;
  quantidade: number;
}
