import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CARDAPIO } from '../../data/cardapio';
import { CarrinhoService } from '../../services/carrinho.service';
import { Carrinho } from './carrinho';

describe('Carrinho: busca por CEP', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [Carrinho],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const carrinho = TestBed.inject(CarrinhoService);
    carrinho.adicionar(CARDAPIO[0]);
    carrinho.abrir();
  });

  async function abrirTela() {
    const fixture = TestBed.createComponent(Carrinho);
    await fixture.whenStable();
    const tela = fixture.nativeElement as HTMLElement;
    const digitarCep = async (valor: string) => {
      const campo = tela.querySelector<HTMLInputElement>('[formControlName="cep"]')!;
      campo.value = valor;
      campo.dispatchEvent(new Event('input'));
      await fixture.whenStable();
    };
    return { fixture, tela, digitarCep };
  }

  it('coloca o traço e preenche o endereço quando o CEP existe', async () => {
    const { fixture, tela, digitarCep } = await abrirTela();
    await digitarCep('30130010');
    expect(tela.querySelector<HTMLInputElement>('[formControlName="cep"]')!.value).toBe(
      '30130-010',
    );

    TestBed.inject(HttpTestingController)
      .expectOne('https://viacep.com.br/ws/30130010/json/')
      .flush({
        logradouro: 'Rua da Bahia',
        bairro: 'Centro',
        localidade: 'Belo Horizonte',
        uf: 'MG',
      });
    await fixture.whenStable();

    expect(tela.querySelector<HTMLInputElement>('[formControlName="endereco"]')!.value).toBe(
      'Rua da Bahia, Centro, Belo Horizonte/MG',
    );
    expect(tela.querySelector('#status-cep')?.textContent).toContain('Só falta o número');
  });

  it('avisa quando o CEP não existe e não mexe no endereço', async () => {
    const { fixture, tela, digitarCep } = await abrirTela();
    await digitarCep('99999-999');
    TestBed.inject(HttpTestingController)
      .expectOne('https://viacep.com.br/ws/99999999/json/')
      .flush({ erro: true });
    await fixture.whenStable();

    expect(tela.querySelector('#status-cep')?.textContent).toContain('Não achamos esse CEP');
    expect(tela.querySelector<HTMLInputElement>('[formControlName="endereco"]')!.value).toBe('');
  });

  it('avisa quando a busca falha (sem internet)', async () => {
    const { fixture, tela, digitarCep } = await abrirTela();
    await digitarCep('30130010');
    TestBed.inject(HttpTestingController)
      .expectOne('https://viacep.com.br/ws/30130010/json/')
      .error(new ProgressEvent('error'));
    await fixture.whenStable();
    expect(tela.querySelector('#status-cep')?.textContent).toContain('Não deu para buscar agora');
  });
});
