import { formatarCep, limparCep, textoEndereco } from './cep';

describe('cep', () => {
  it('deixa só os números, no máximo 8', () => {
    expect(limparCep('35.680-000 ')).toBe('35680000');
    expect(limparCep('1234567890')).toBe('12345678');
  });

  it('coloca o traço enquanto digita', () => {
    expect(formatarCep('356')).toBe('356');
    expect(formatarCep('356800')).toBe('35680-0');
    expect(formatarCep('35680000')).toBe('35680-000');
  });

  it('monta o endereço e pula o que estiver vazio', () => {
    expect(textoEndereco({ rua: 'Rua A', bairro: 'Centro', cidade: 'Itaúna', uf: 'MG' })).toBe(
      'Rua A, Centro, Itaúna/MG',
    );
    // Cidade pequena com CEP único: não tem rua nem bairro.
    expect(textoEndereco({ rua: '', bairro: '', cidade: 'Itaguara', uf: 'MG' })).toBe(
      'Itaguara/MG',
    );
  });
});
