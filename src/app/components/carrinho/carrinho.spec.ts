import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CARDAPIO } from '../../data/cardapio';
import { CarrinhoService } from '../../services/carrinho.service';
import { Carrinho } from './carrinho';

describe('Carrinho: formulário de entrega', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ imports: [Carrinho], providers: [provideRouter([])] });
    const carrinho = TestBed.inject(CarrinhoService);
    carrinho.adicionar(CARDAPIO[0]);
    carrinho.abrir();
  });

  async function abrirTela() {
    const fixture = TestBed.createComponent(Carrinho);
    await fixture.whenStable();
    const tela = fixture.nativeElement as HTMLElement;
    const preencher = (campo: string, valor: string) => {
      const input = tela.querySelector<HTMLInputElement>(`[formControlName="${campo}"]`)!;
      input.value = valor;
      input.dispatchEvent(new Event('input'));
    };
    return { fixture, tela, preencher };
  }

  it('pede rua, número e bairro e avisa a taxa fixa', async () => {
    const { fixture, tela } = await abrirTela();
    expect(tela.querySelector('.aviso-entrega')?.textContent).toContain('taxa fixa de R$ 7,00');

    tela.querySelector<HTMLButtonElement>('button.enviar')!.click();
    await fixture.whenStable();
    const erros = [...tela.querySelectorAll('.campo em')].map((e) => e.textContent?.trim());
    expect(erros).toEqual([
      'Digite seu nome.',
      'Digite a rua para a entrega.',
      'Digite o número da casa.',
      'Digite o bairro.',
    ]);
  });

  it('envia para o WhatsApp com o endereço completo', async () => {
    const abrir = vi.spyOn(window, 'open').mockReturnValue(null);
    const { fixture, tela, preencher } = await abrirTela();
    preencher('nome', 'Ana');
    preencher('endereco', 'Rua das Flores');
    preencher('numero', '120');
    preencher('bairro', 'Centro');
    tela.querySelector<HTMLButtonElement>('button.enviar')!.click();
    await fixture.whenStable();

    const mensagem = decodeURIComponent(String(abrir.mock.calls[0][0]).split('text=')[1]);
    expect(mensagem).toContain('Entregar em: Rua das Flores, 120 - Centro');
    expect(mensagem).toContain('Entrega: R$ 7,00');
    abrir.mockRestore();
  });
});
