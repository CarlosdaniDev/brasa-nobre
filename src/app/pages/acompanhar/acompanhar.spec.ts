import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { PedidosService } from '../../services/pedidos.service';
import { PedidoAcompanhado } from '../../utils/acompanhamento';
import { Acompanhar } from './acompanhar';

const pedido: PedidoAcompanhado = {
  id: 'abc',
  codigo: 42,
  criado_em: '2026-12-15T23:00:00Z',
  status: 'preparo',
  historico: { recebido: '2026-12-15T23:00:00Z', preparo: '2026-12-15T23:04:00Z' },
  nome: 'Ana',
  entrega: 'entrega',
  pagamento: 'pix',
  itens: [{ nome: 'Smash Nobre', quantidade: 2, detalhes: 'Mal passado', preco: 78 }],
  subtotal: 78,
  taxa: 7,
  total: 85,
};

describe('Página de acompanhamento', () => {
  let avisar: (mudanca: Pick<PedidoAcompanhado, 'status' | 'historico'>) => void;
  const buscar = vi.fn();
  const esquecer = vi.fn();

  beforeEach(() => {
    buscar.mockReset();
    esquecer.mockReset();
    TestBed.configureTestingModule({
      imports: [Acompanhar],
      providers: [
        provideRouter([]),
        {
          provide: PedidosService,
          useValue: {
            disponivel: true,
            ultimo: signal(null),
            buscar,
            esquecer,
            ouvir: (_id: string, cb: typeof avisar) => {
              avisar = cb;
              return () => {};
            },
          },
        },
      ],
    });
  });

  async function abrir(id = 'abc') {
    const fixture = TestBed.createComponent(Acompanhar);
    fixture.componentRef.setInput('id', id);
    await vi.waitFor(() => expect(buscar).toHaveBeenCalled());
    await fixture.whenStable();
    return { fixture, tela: fixture.nativeElement as HTMLElement };
  }

  it('mostra o passo atual, os horários e o resumo', async () => {
    buscar.mockResolvedValue(pedido);
    const { tela } = await abrir();
    expect(tela.querySelector('h1')?.textContent).toContain('Oi, Ana!');
    expect(tela.textContent).toContain('Pedido #0042');
    const passos = [...tela.querySelectorAll('.passos li')];
    expect(passos.map((li) => li.className)).toEqual(['feito', 'atual', 'falta', 'falta']);
    expect(passos[1].getAttribute('aria-current')).toBe('step');
    expect(passos[1].textContent).toContain('20:04');
    expect(tela.querySelector('.resumo')?.textContent).toContain('R$ 85,00');
  });

  it('atualiza sozinha quando a cozinha muda o status', async () => {
    buscar.mockResolvedValue(pedido);
    const { fixture, tela } = await abrir();
    avisar({
      status: 'entregue',
      historico: {
        ...pedido.historico,
        saiu: '2026-12-15T23:20:00Z',
        entregue: '2026-12-15T23:35:00Z',
      },
    });
    await fixture.whenStable();
    expect(tela.querySelector('.frase')?.textContent).toContain('Entregue');
    expect(esquecer).toHaveBeenCalledWith('abc');
  });

  it('avisa quando o link não leva a nenhum pedido', async () => {
    buscar.mockResolvedValue(null);
    const { tela } = await abrir('nao-existe');
    expect(tela.querySelector('h1')?.textContent).toContain('Pedido não encontrado');
  });
});
