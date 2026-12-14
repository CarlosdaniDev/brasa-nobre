import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CARDAPIO } from '../../data/cardapio';
import { CarrinhoService } from '../../services/carrinho.service';
import { HorarioService } from '../../services/horario.service';
import { PedidosService } from '../../services/pedidos.service';
import { statusDaLoja } from '../../utils/horario';
import { Carrinho } from './carrinho';

/** Relógio de mentira: por padrão, terça (15/12/2026) às 20h, com a casa aberta. */
const loja = signal(statusDaLoja(new Date(2026, 11, 15, 20, 0)));

describe('Carrinho: formulário de entrega', () => {
  beforeEach(() => {
    localStorage.clear();
    loja.set(statusDaLoja(new Date(2026, 11, 15, 20, 0)));
    TestBed.configureTestingModule({
      imports: [Carrinho],
      providers: [
        provideRouter([]),
        { provide: HorarioService, useValue: { status: loja } },
        // Sem banco: o pedido vai só pelo WhatsApp (o caminho com banco é testado mais abaixo).
        { provide: PedidosService, useValue: { disponivel: false, ultimo: signal(null) } },
      ],
    });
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

    tela.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    await fixture.whenStable();
    const erros = [...tela.querySelectorAll('.campo em')].map((e) => e.textContent?.trim());
    expect(erros).toEqual([
      'Digite seu nome.',
      'Digite a rua para a entrega.',
      'Digite o número da casa.',
      'Digite o bairro.',
    ]);
  });

  it('mostra a mensagem para revisar e só depois abre o WhatsApp', async () => {
    const abrir = vi.spyOn(window, 'open').mockReturnValue(null);
    const { fixture, tela, preencher } = await abrirTela();
    preencher('nome', 'Ana');
    preencher('endereco', 'Rua das Flores');
    preencher('numero', '120');
    preencher('bairro', 'Centro');
    tela.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    await fixture.whenStable();

    // Primeiro aparece a revisão, sem abrir nada ainda.
    expect(abrir).not.toHaveBeenCalled();
    expect(tela.querySelector('.bolha')?.textContent).toContain('Rua das Flores, 120 - Centro');

    tela.querySelector<HTMLButtonElement>('button.enviar')!.click();
    await fixture.whenStable();

    const mensagem = decodeURIComponent(String(abrir.mock.calls[0][0]).split('text=')[1]);
    expect(mensagem).toContain('Entregar em: Rua das Flores, 120 - Centro');
    expect(mensagem).toContain('Entrega: R$ 7,00');
    expect(tela.textContent).toContain('Pedido enviado!');
    abrir.mockRestore();
  });

  it('lembra os dados e o último pedido para a próxima vez', async () => {
    const abrir = vi.spyOn(window, 'open').mockReturnValue(null);
    const primeira = await abrirTela();
    primeira.preencher('nome', 'Ana');
    primeira.preencher('endereco', 'Rua das Flores');
    primeira.preencher('numero', '120');
    primeira.preencher('bairro', 'Centro');
    primeira.tela.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    await primeira.fixture.whenStable();
    primeira.tela.querySelector<HTMLButtonElement>('button.enviar')!.click();
    await primeira.fixture.whenStable();
    abrir.mockRestore();

    // Novo acesso ao site: carrinho vazio, mas com "Pedir de novo" e nome já preenchido.
    TestBed.inject(CarrinhoService).limpar();
    const { fixture, tela } = await abrirTela();
    const botao = [...tela.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Pedir de novo'),
    )!;
    expect(tela.textContent).toContain(`1x ${CARDAPIO[0].nome}`);
    botao.click();
    await fixture.whenStable();
    const nome = tela.querySelector<HTMLInputElement>('[formControlName="nome"]')!;
    expect(nome.value).toBe('Ana');
  });

  it('não deixa pedir troco para um valor menor que o total', async () => {
    const { fixture, tela, preencher } = await abrirTela();
    preencher('nome', 'Ana');
    tela.querySelector<HTMLInputElement>('input[value="retirada"]')!.click();
    await fixture.whenStable();
    tela.querySelector<HTMLInputElement>('input[value="dinheiro"]')!.click();
    await fixture.whenStable();
    preencher('troco', '10');
    await fixture.whenStable();
    expect(tela.querySelector('#erro-troco')?.textContent).toContain('maior que o total');

    tela.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    await fixture.whenStable();
    expect(tela.querySelector('.bolha')).toBeNull();
  });

  it('não deixa mandar pedido com a casa fechada', async () => {
    loja.set(statusDaLoja(new Date(2026, 11, 15, 23, 45)));
    const { tela } = await abrirTela();
    const botao = tela.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    expect(botao.disabled).toBe(true);
    expect(botao.textContent).toContain('Pedidos liberados amanhã às 17h30');
    expect(tela.querySelector('.aviso-fechado')?.textContent).toContain('Estamos fechados agora');
  });

  it('libera o pedido meia hora antes de abrir', async () => {
    loja.set(statusDaLoja(new Date(2026, 11, 15, 17, 40)));
    const { tela } = await abrirTela();
    const botao = tela.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    expect(botao.disabled).toBe(false);
    expect(botao.textContent).toContain('Revisar pedido');
    expect(tela.querySelector('.aviso-fechado')?.textContent).toContain('Abrimos às 18h');
  });

  it('esvazia o carrinho de uma vez, depois de confirmar', async () => {
    const carrinho = TestBed.inject(CarrinhoService);
    carrinho.adicionar(CARDAPIO[1]);
    const { fixture, tela } = await abrirTela();
    const botao = (texto: string) =>
      [...tela.querySelectorAll<HTMLButtonElement>('.esvaziar button')].find((b) =>
        b.textContent?.includes(texto),
      )!;

    botao('Esvaziar carrinho').click();
    await fixture.whenStable();
    botao('Cancelar').click();
    await fixture.whenStable();
    expect(carrinho.itens().length).toBe(2);

    botao('Esvaziar carrinho').click();
    await fixture.whenStable();
    botao('Sim, esvaziar').click();
    await fixture.whenStable();
    expect(carrinho.itens().length).toBe(0);
    expect(tela.textContent).toContain('Seu pedido está vazio');
  });
});

describe('Carrinho: acompanhamento do pedido', () => {
  const criar = vi.fn();
  const lembrar = vi.fn();

  beforeEach(() => {
    localStorage.clear();
    criar.mockReset();
    lembrar.mockReset();
    loja.set(statusDaLoja(new Date(2026, 11, 15, 20, 0)));
    TestBed.configureTestingModule({
      imports: [Carrinho],
      providers: [
        provideRouter([]),
        { provide: HorarioService, useValue: { status: loja } },
        {
          provide: PedidosService,
          useValue: { disponivel: true, ultimo: signal(null), criar, lembrar },
        },
      ],
    });
    const carrinho = TestBed.inject(CarrinhoService);
    carrinho.adicionar(CARDAPIO[0]);
    carrinho.abrir();
  });

  async function enviarPedido() {
    const fixture = TestBed.createComponent(Carrinho);
    await fixture.whenStable();
    const tela = fixture.nativeElement as HTMLElement;
    const input = tela.querySelector<HTMLInputElement>('[formControlName="nome"]')!;
    input.value = 'Ana';
    input.dispatchEvent(new Event('input'));
    tela.querySelector<HTMLInputElement>('input[value="retirada"]')!.click();
    await fixture.whenStable();
    tela.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    await fixture.whenStable();
    expect(tela.querySelector('.nota-acompanhar')).not.toBeNull();
    tela.querySelector<HTMLButtonElement>('button.enviar')!.click();
    await vi.waitFor(() => expect(tela.textContent).toContain('enviado!'));
    await fixture.whenStable();
    return tela;
  }

  it('salva o pedido e manda número e link de acompanhamento no WhatsApp', async () => {
    criar.mockResolvedValue({ id: 'abc-123', codigo: 42 });
    const aba = { opener: {}, location: { href: '' } };
    const abrir = vi.spyOn(window, 'open').mockReturnValue(aba as unknown as Window);

    const tela = await enviarPedido();

    // A aba abre já no clique (vazia) e recebe o link depois que o pedido foi salvo.
    expect(abrir).toHaveBeenCalledWith('', '_blank');
    expect(criar.mock.calls[0][0]).toMatchObject({ nome: 'Ana', entrega: 'retirada' });
    const mensagem = decodeURIComponent(aba.location.href.split('text=')[1]);
    expect(mensagem).toContain('*Novo pedido #0042 - Brasa Nobre*');
    expect(mensagem).toMatch(/Acompanhe o pedido: http.*\/pedido\/abc-123$/);
    expect(aba.opener).toBeNull();
    expect(lembrar).toHaveBeenCalledWith({ id: 'abc-123', codigo: 42 });

    expect(tela.textContent).toContain('Pedido #0042 enviado!');
    const link = [...tela.querySelectorAll('a')].find((a) => a.textContent?.includes('Acompanhar'));
    expect(link?.getAttribute('href')).toBe('/pedido/abc-123');
    abrir.mockRestore();
  });

  it('se o banco falhar, o pedido segue só pelo WhatsApp', async () => {
    criar.mockRejectedValue(new Error('fora do ar'));
    const aba = { opener: {}, location: { href: '' } };
    const abrir = vi.spyOn(window, 'open').mockReturnValue(aba as unknown as Window);

    const tela = await enviarPedido();

    const mensagem = decodeURIComponent(aba.location.href.split('text=')[1]);
    expect(mensagem).toContain('*Novo pedido - Brasa Nobre*');
    expect(mensagem).not.toContain('Acompanhe');
    expect(tela.textContent).toContain('Pedido enviado!');
    expect(lembrar).not.toHaveBeenCalled();
    abrir.mockRestore();
  });
});
