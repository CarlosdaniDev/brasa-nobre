import { DadosCliente } from './pedido';
import { esquecerCliente, lerCliente, salvarCliente } from './memoria';

const cliente: DadosCliente = {
  nome: ' Ana ',
  entrega: 'entrega',
  endereco: 'Rua das Flores',
  numero: '10',
  bairro: 'Centro',
  pagamento: 'dinheiro',
  troco: '100',
  observacao: 'sem cebola',
};

describe('memoria do cliente', () => {
  beforeEach(() => localStorage.clear());

  it('começa sem nada salvo', () => {
    expect(lerCliente()).toBeNull();
  });

  it('lembra nome, endereço e pagamento, mas não troco nem observação', () => {
    salvarCliente(cliente);
    expect(lerCliente()).toEqual({
      nome: 'Ana',
      entrega: 'entrega',
      endereco: 'Rua das Flores',
      numero: '10',
      bairro: 'Centro',
      pagamento: 'dinheiro',
    });
  });

  it('esquece os dados quando a pessoa pede', () => {
    salvarCliente(cliente);
    esquecerCliente();
    expect(lerCliente()).toBeNull();
  });

  it('ignora dados estragados', () => {
    localStorage.setItem('brasa-nobre:cliente', '{quebrado');
    expect(lerCliente()).toBeNull();
    localStorage.setItem('brasa-nobre:cliente', JSON.stringify({ nome: 'Bia', pagamento: 'ouro' }));
    expect(lerCliente()?.pagamento).toBe('pix');
  });
});
