import { Produto } from '../models/produto';

/**
 * Escolhe itens para o "Combina com": primeiro de outras categorias
 * (burger sugere acompanhamento e combo), depois da mesma. Nunca repete o próprio item.
 */
export function sugestoesPara(produto: Produto, cardapio: Produto[], limite = 3): Produto[] {
  const outros = cardapio.filter((p) => p.id !== produto.id);
  const deOutraCategoria = outros.filter((p) => p.categoria !== produto.categoria);
  const daMesma = outros.filter((p) => p.categoria === produto.categoria);
  return [...deOutraCategoria, ...daMesma].slice(0, limite);
}
