import { Categoria, Produto } from '../models/produto';

export type Filtro = Categoria | 'todos';

/** Deixa o texto sem acento e em minúsculas, para "cebola" achar "Cebola" e "acai" achar "açaí". */
export function semAcento(texto: string): string {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

/**
 * Filtra o cardápio pela aba escolhida e pelo que foi digitado na busca.
 * Quando tem busca, procura em todas as categorias (no nome, descrição e ingredientes).
 * Cada palavra digitada precisa aparecer em algum lugar: "bacon cheddar" acha lanches com os dois.
 */
export function filtrarCardapio(cardapio: Produto[], filtro: Filtro, busca: string): Produto[] {
  const palavras = semAcento(busca).split(/\s+/).filter(Boolean);
  if (palavras.length === 0) {
    return filtro === 'todos' ? cardapio : cardapio.filter((p) => p.categoria === filtro);
  }
  return cardapio.filter((p) => {
    const texto = semAcento([p.nome, p.descricao, ...p.ingredientes].join(' '));
    return palavras.every((palavra) => texto.includes(palavra));
  });
}
