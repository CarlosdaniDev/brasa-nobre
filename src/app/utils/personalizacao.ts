import { ADICIONAIS, PONTOS } from '../data/cardapio';
import { Escolhas, ItemCarrinho, Produto } from '../models/produto';

/** Escolhas de quem só aperta o "+" no card: ao ponto (se tiver carne) e sem adicionais. */
export function escolhasPadrao(produto: Produto): Escolhas {
  return produto.personalizacao?.ponto ? { ponto: 'ponto', adicionais: [] } : { adicionais: [] };
}

/** Deixa as escolhas num formato único: só adicionais que existem, sem repetir, em ordem. */
export function normalizarEscolhas(produto: Produto, escolhas: Escolhas): Escolhas {
  if (!produto.personalizacao) return { adicionais: [] };
  const validos = ADICIONAIS.map((a) => a.id);
  const adicionais = [...new Set(escolhas.adicionais)].filter((id) => validos.includes(id)).sort();
  if (!produto.personalizacao.ponto) return { adicionais };
  const ponto = PONTOS.some((p) => p.id === escolhas.ponto) ? escolhas.ponto : 'ponto';
  return { ponto, adicionais };
}

export function chaveDoItem(produto: Produto, escolhas: Escolhas): string {
  return [produto.id, escolhas.ponto ?? '', escolhas.adicionais.join(',')].join('|');
}

/** Preço de uma unidade: lanche + adicionais. */
export function precoUnitario(produto: Produto, escolhas: Escolhas): number {
  return escolhas.adicionais.reduce(
    (soma, id) => soma + (ADICIONAIS.find((a) => a.id === id)?.preco ?? 0),
    produto.preco,
  );
}

export function precoDoItem(item: ItemCarrinho): number {
  return precoUnitario(item.produto, item.escolhas) * item.quantidade;
}

/** Texto curto das escolhas, ex: "Mal passado · + Bacon extra, Cheddar extra". Vazio se for o padrão. */
export function descreverEscolhas(escolhas: Escolhas): string {
  const partes: string[] = [];
  if (escolhas.ponto) partes.push(PONTOS.find((p) => p.id === escolhas.ponto)!.nome);
  if (escolhas.adicionais.length) {
    const nomes = escolhas.adicionais.map((id) => ADICIONAIS.find((a) => a.id === id)!.nome);
    partes.push(`+ ${nomes.join(', ')}`);
  }
  return partes.join(' · ');
}
