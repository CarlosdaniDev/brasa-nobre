import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { PedidosService } from '../../services/pedidos.service';
import { PedidoCozinha } from '../../utils/acompanhamento';
import { Cozinha } from './cozinha';

function pedido(parcial: Partial<PedidoCozinha>): PedidoCozinha {
  return {
    id: 'a',
    codigo: 1,
    criado_em: new Date().toISOString(),
    status: 'recebido',
    historico: {},
    nome: 'Ana Souza',
    entrega: 'entrega',
    endereco: 'Rua das Flores',
    numero: '120',
    bairro: 'Centro',
    pagamento: 'dinheiro',
    troco: '100',
    observacao: 'Sem cebola',
    itens: [{ nome: 'Smash Nobre', quantidade: 1, detalhes: '', preco: 39 }],
    subtotal: 39,
    taxa: 7,
    total: 46,
    ...parcial,
  };
}

describe('Painel da cozinha', () => {
  const usuario = signal<string | null>(null);
  const mudarStatus = vi.fn();
  const entrar = vi.fn();
  const lista = [
    pedido({ id: 'a', codigo: 1 }),
    pedido({ id: 'b', codigo: 2, status: 'preparo', entrega: 'retirada' }),
    pedido({ id: 'c', codigo: 3, status: 'entregue' }),
  ];

  beforeEach(() => {
    usuario.set(null);
    mudarStatus.mockReset().mockResolvedValue(undefined);
    entrar.mockReset().mockImplementation(async () => usuario.set('cozinha@brasa.com'));
    TestBed.configureTestingModule({
      imports: [Cozinha],
      providers: [
        {
          provide: PedidosService,
          useValue: {
            disponivel: true,
            usuario,
            verificarSessao: async () => {},
            entrar,
            sair: async () => usuario.set(null),
            pedidosDoDia: async () => lista,
            ehEquipe: async () => true,
            mudarStatus,
            ouvirCozinha: () => () => {},
          },
        },
      ],
    });
  });

  async function abrir() {
    const fixture = TestBed.createComponent(Cozinha);
    await fixture.whenStable();
    return { fixture, tela: fixture.nativeElement as HTMLElement };
  }

  it('pede login e, depois de entrar, mostra os pedidos por coluna', async () => {
    const { fixture, tela } = await abrir();
    expect(tela.querySelector('input[type="password"]')).not.toBeNull();

    const preencher = (nome: string, valor: string) => {
      const input = tela.querySelector<HTMLInputElement>(`[formControlName="${nome}"]`)!;
      input.value = valor;
      input.dispatchEvent(new Event('input'));
    };
    preencher('email', 'cozinha@brasa.com');
    preencher('senha', 'segredo');
    tela.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    await vi.waitFor(() => expect(tela.querySelectorAll('.pedido').length).toBe(2));
    await fixture.whenStable();

    expect(entrar).toHaveBeenCalledWith('cozinha@brasa.com', 'segredo');
    const colunas = [...tela.querySelectorAll('.coluna')];
    expect(colunas[0].textContent).toContain('#0001');
    expect(colunas[0].textContent).toContain('Rua das Flores, 120 – Centro');
    expect(colunas[0].textContent).toContain('troco para 100');
    expect(colunas[1].textContent).toContain('Avisar que está pronto');
    expect(tela.querySelector('.finalizados')?.textContent).toContain('Finalizados hoje (1)');
  });

  it('avança o pedido para o próximo passo', async () => {
    usuario.set('cozinha@brasa.com');
    const { fixture, tela } = await abrir();
    await vi.waitFor(() => expect(tela.querySelectorAll('.pedido').length).toBe(2));
    await fixture.whenStable();

    const botao = [...tela.querySelectorAll<HTMLButtonElement>('.coluna button')].find((b) =>
      b.textContent?.includes('Começar preparo'),
    )!;
    botao.click();
    await vi.waitFor(() => expect(mudarStatus).toHaveBeenCalledWith('a', 'preparo'));
    await fixture.whenStable();
    expect(tela.querySelectorAll('.coluna')[1].textContent).toContain('#0001');
  });
});
