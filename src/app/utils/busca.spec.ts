import { CARDAPIO } from '../data/cardapio';
import { filtrarCardapio, semAcento } from './busca';

const nomes = (lista: { nome: string }[]) => lista.map((p) => p.nome);

describe('busca no cardápio', () => {
  it('tira acentos e deixa minúsculo', () => {
    expect(semAcento('  Cebola Caramelizada à Moda ')).toBe('cebola caramelizada a moda');
  });

  it('sem busca, mostra só a aba escolhida', () => {
    const combos = filtrarCardapio(CARDAPIO, 'combos', '');
    expect(combos.every((p) => p.categoria === 'combos')).toBe(true);
    expect(filtrarCardapio(CARDAPIO, 'todos', '  ')).toHaveLength(CARDAPIO.length);
  });

  it('com busca, procura em todas as categorias e ignora acento', () => {
    const achados = nomes(filtrarCardapio(CARDAPIO, 'burgers', 'paprica'));
    expect(achados).toContain('Fritas Rústicas');
  });

  it('todas as palavras precisam aparecer', () => {
    const achados = filtrarCardapio(CARDAPIO, 'todos', 'bacon queijo');
    expect(achados.length).toBeGreaterThan(0);
    for (const p of achados) {
      const texto = semAcento([p.nome, p.descricao, ...p.ingredientes].join(' '));
      expect(texto).toContain('bacon');
      expect(texto).toContain('queijo');
    }
  });

  it('não acha nada quando a palavra não existe', () => {
    expect(filtrarCardapio(CARDAPIO, 'todos', 'pizza')).toEqual([]);
  });
});
