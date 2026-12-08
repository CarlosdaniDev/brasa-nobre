import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { CepService, EnderecoCep } from './cep.service';

describe('CepService', () => {
  let servico: CepService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    servico = TestBed.inject(CepService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('busca no ViaCEP e devolve rua, bairro, cidade e UF', () => {
    let resultado: EnderecoCep | null | undefined;
    servico.buscar('30130010').subscribe((r) => (resultado = r));

    const pedido = http.expectOne('https://viacep.com.br/ws/30130010/json/');
    expect(pedido.request.method).toBe('GET');
    pedido.flush({
      logradouro: 'Praça Sete de Setembro',
      bairro: 'Centro',
      localidade: 'Belo Horizonte',
      uf: 'MG',
    });

    expect(resultado).toEqual({
      rua: 'Praça Sete de Setembro',
      bairro: 'Centro',
      cidade: 'Belo Horizonte',
      uf: 'MG',
    });
  });

  it('devolve null quando o CEP não existe', () => {
    let resultado: EnderecoCep | null | undefined;
    servico.buscar('99999999').subscribe((r) => (resultado = r));
    http.expectOne('https://viacep.com.br/ws/99999999/json/').flush({ erro: 'true' });
    expect(resultado).toBeNull();
  });
});
