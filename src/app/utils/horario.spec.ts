import { statusDaLoja } from './horario';

/** Monta uma data local. Dezembro de 2026: dia 13 é domingo, 14 é segunda, 15 é terça. */
function em(dia: number, hora: number, minuto = 0): Date {
  return new Date(2026, 11, dia, hora, minuto);
}

describe('horario', () => {
  it('está aberto durante o expediente', () => {
    const status = statusDaLoja(em(15, 20));
    expect(status.aberto).toBe(true);
    expect(status.texto).toBe('Aberto agora · fecha às 23h30');
  });

  it('abre às 18h em ponto e fecha às 23h30 em ponto', () => {
    expect(statusDaLoja(em(15, 18, 0)).aberto).toBe(true);
    expect(statusDaLoja(em(15, 23, 29)).aberto).toBe(true);
    expect(statusDaLoja(em(15, 23, 30)).aberto).toBe(false);
  });

  it('antes das 18h avisa que abre hoje', () => {
    const status = statusDaLoja(em(16, 14));
    expect(status.aberto).toBe(false);
    expect(status.texto).toBe('Fechado · abre hoje às 18h');
  });

  it('depois de fechar avisa que abre amanhã', () => {
    expect(statusDaLoja(em(16, 23, 45)).proximaAbertura).toBe('amanhã às 18h');
  });

  it('domingo à noite pula a segunda e abre na terça', () => {
    expect(statusDaLoja(em(13, 23, 50)).proximaAbertura).toBe('terça às 18h');
  });

  it('segunda-feira fica fechado o dia todo e abre amanhã', () => {
    const status = statusDaLoja(em(14, 20));
    expect(status.aberto).toBe(false);
    expect(status.proximaAbertura).toBe('amanhã às 18h');
  });

  it('madrugada de domingo abre no mesmo dia', () => {
    expect(statusDaLoja(em(13, 2)).proximaAbertura).toBe('hoje às 18h');
  });

  it('libera pedidos 30 minutos antes de abrir', () => {
    expect(statusDaLoja(em(15, 17, 29)).aceitaPedidos).toBe(false);
    const antes = statusDaLoja(em(15, 17, 30));
    expect(antes.aceitaPedidos).toBe(true);
    expect(antes.aberto).toBe(false);
    expect(antes.texto).toBe('Abre às 18h · já aceitando pedidos');
    expect(statusDaLoja(em(15, 21)).aceitaPedidos).toBe(true);
  });

  it('não aceita pedidos depois do expediente nem na segunda', () => {
    expect(statusDaLoja(em(15, 23, 30)).aceitaPedidos).toBe(false);
    expect(statusDaLoja(em(15, 23, 30)).liberaPedidos).toBe('amanhã às 17h30');
    expect(statusDaLoja(em(15, 3)).liberaPedidos).toBe('hoje às 17h30');
    const segunda = statusDaLoja(em(14, 17, 45));
    expect(segunda.aceitaPedidos).toBe(false);
    expect(segunda.liberaPedidos).toBe('amanhã às 17h30');
    expect(statusDaLoja(em(13, 23, 50)).liberaPedidos).toBe('terça às 17h30');
  });
});
