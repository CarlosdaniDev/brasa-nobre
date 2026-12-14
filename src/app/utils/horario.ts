/**
 * Horário de funcionamento: terça a domingo, das 18h às 23h30.
 * Segunda-feira a casa fica fechada.
 */
export const DIAS_ABERTOS = [0, 2, 3, 4, 5, 6]; // 0 = domingo, 1 = segunda...
export const ABRE_MINUTOS = 18 * 60; // 18h00
export const FECHA_MINUTOS = 23 * 60 + 30; // 23h30
/** Os pedidos são liberados 30 minutos antes de abrir (17h30) e vão até a hora de fechar. */
export const LIBERA_PEDIDOS_MINUTOS = ABRE_MINUTOS - 30;

const NOMES_DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

export interface StatusLoja {
  aberto: boolean;
  /** Texto curto para o selo. Ex: "Aberto agora · fecha às 23h30". */
  texto: string;
  /** Quando abre de novo, para usar em frases. Ex: "hoje às 18h", "terça às 18h". */
  proximaAbertura: string;
  /** Se o cliente já pode mandar o pedido (das 17h30 às 23h30 nos dias abertos). */
  aceitaPedidos: boolean;
  /** Quando os pedidos voltam a ser aceitos. Ex: "hoje às 17h30", "terça às 17h30". */
  liberaPedidos: string;
}

function minutosDoDia(data: Date): number {
  return data.getHours() * 60 + data.getMinutes();
}

/** Diz se a loja está aberta no momento informado e quando abre de novo. */
export function statusDaLoja(agora: Date): StatusLoja {
  const dia = agora.getDay();
  const minutos = minutosDoDia(agora);
  const abreHoje = DIAS_ABERTOS.includes(dia);

  if (abreHoje && minutos >= ABRE_MINUTOS && minutos < FECHA_MINUTOS) {
    return {
      aberto: true,
      texto: 'Aberto agora · fecha às 23h30',
      proximaAbertura: '',
      aceitaPedidos: true,
      liberaPedidos: '',
    };
  }

  if (abreHoje && minutos >= LIBERA_PEDIDOS_MINUTOS && minutos < ABRE_MINUTOS) {
    return {
      aberto: false,
      texto: 'Abre às 18h · já aceitando pedidos',
      proximaAbertura: 'hoje às 18h',
      aceitaPedidos: true,
      liberaPedidos: '',
    };
  }

  let quando: string;
  if (abreHoje && minutos < ABRE_MINUTOS) {
    quando = 'hoje';
  } else {
    // Procura o próximo dia em que a casa abre.
    let diasAte = 1;
    while (!DIAS_ABERTOS.includes((dia + diasAte) % 7)) diasAte++;
    quando = diasAte === 1 ? 'amanhã' : NOMES_DIAS[(dia + diasAte) % 7];
  }
  const proximaAbertura = `${quando} às 18h`;

  return {
    aberto: false,
    texto: `Fechado · abre ${proximaAbertura}`,
    proximaAbertura,
    aceitaPedidos: false,
    liberaPedidos: `${quando} às 17h30`,
  };
}
