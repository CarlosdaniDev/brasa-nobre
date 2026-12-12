import { DadosCliente, FormaEntrega, FormaPagamento } from './pedido';

const CHAVE_CLIENTE = 'brasa-nobre:cliente';

/** Só o que vale a pena lembrar para o próximo pedido (troco e observação mudam toda vez). */
export type ClienteSalvo = Pick<
  DadosCliente,
  'nome' | 'entrega' | 'endereco' | 'numero' | 'bairro' | 'pagamento'
>;

const ENTREGAS: FormaEntrega[] = ['entrega', 'retirada'];
const PAGAMENTOS: FormaPagamento[] = ['pix', 'cartao', 'dinheiro'];

export function lerCliente(): ClienteSalvo | null {
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE_CLIENTE) ?? 'null');
    if (!salvo || typeof salvo.nome !== 'string') return null;
    const texto = (v: unknown) => (typeof v === 'string' ? v : '');
    return {
      nome: salvo.nome,
      entrega: ENTREGAS.includes(salvo.entrega) ? salvo.entrega : 'entrega',
      endereco: texto(salvo.endereco),
      numero: texto(salvo.numero),
      bairro: texto(salvo.bairro),
      pagamento: PAGAMENTOS.includes(salvo.pagamento) ? salvo.pagamento : 'pix',
    };
  } catch {
    return null;
  }
}

export function salvarCliente(dados: DadosCliente): void {
  const { nome, entrega, endereco, numero, bairro, pagamento } = dados;
  const salvo: ClienteSalvo = { nome: nome.trim(), entrega, endereco, numero, bairro, pagamento };
  try {
    localStorage.setItem(CHAVE_CLIENTE, JSON.stringify(salvo));
  } catch {
    // Sem localStorage: só não lembra.
  }
}

export function esquecerCliente(): void {
  try {
    localStorage.removeItem(CHAVE_CLIENTE);
  } catch {
    // nada a fazer
  }
}
