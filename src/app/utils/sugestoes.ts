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

/**
 * Sugestão do carrinho: se tem lanche mas nada de batata (nem combo, que já vem com batata),
 * oferece o primeiro acompanhamento do cardápio. Senão, não sugere nada.
 */
export function acompanhamentoSugerido(
  itens: { produto: Produto }[],
  cardapio: Produto[],
): Produto | null {
  const temLanche = itens.some((i) => i.produto.categoria === 'burgers');
  const jaTemBatata = itens.some(
    (i) => i.produto.categoria === 'acompanhamentos' || i.produto.categoria === 'combos',
  );
  if (!temLanche || jaTemBatata) return null;
  return cardapio.find((p) => p.categoria === 'acompanhamentos') ?? null;
}

/**
 * Depois da batata, oferece uma bebida: se o pedido tem comida e nenhuma bebida,
 * sugere a primeira bebida do cardápio.
 */
export function bebidaSugerida(itens: { produto: Produto }[], cardapio: Produto[]): Produto | null {
  const temComida = itens.some((i) => i.produto.categoria !== 'bebidas');
  const temBebida = itens.some((i) => i.produto.categoria === 'bebidas');
  if (!temComida || temBebida) return null;
  return cardapio.find((p) => p.categoria === 'bebidas') ?? null;
}
