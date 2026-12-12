/**
 * Horário de funcionamento: terça a domingo, das 18h às 23h30.
 * Segunda-feira a casa fica fechada.
 */
export const DIAS_ABERTOS = [0, 2, 3, 4, 5, 6]; // 0 = domingo, 1 = segunda...
export const ABRE_MINUTOS = 18 * 60; // 18h00
export const FECHA_MINUTOS = 23 * 60 + 30; // 23h30

const NOMES_DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

export interface StatusLoja {
  aberto: boolean;
  /** Texto curto para o selo. Ex: "Aberto agora · fecha às 23h30". */
  texto: string;
  /** Quando abre de novo, para usar em frases. Ex: "hoje às 18h", "terça às 18h". */
  proximaAbertura: string;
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
    return { aberto: true, texto: 'Aberto agora · fecha às 23h30', proximaAbertura: '' };
  }

  let proximaAbertura: string;
  if (abreHoje && minutos < ABRE_MINUTOS) {
    proximaAbertura = 'hoje às 18h';
  } else {
    // Procura o próximo dia em que a casa abre.
    let diasAte = 1;
    while (!DIAS_ABERTOS.includes((dia + diasAte) % 7)) diasAte++;
    const nome = diasAte === 1 ? 'amanhã' : NOMES_DIAS[(dia + diasAte) % 7];
    proximaAbertura = `${nome} às 18h`;
  }

  return { aberto: false, texto: `Fechado · abre ${proximaAbertura}`, proximaAbertura };
}
