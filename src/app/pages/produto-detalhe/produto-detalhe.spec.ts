import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Title } from '@angular/platform-browser';
import { routes } from '../../app.routes';
import { CarrinhoService } from '../../services/carrinho.service';

describe('ProdutoDetalhe', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter(routes, withComponentInputBinding())],
    });
  });

  it('abre o lanche pelo endereço e muda o título da aba', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/cardapio/smash-nobre');
    const tela = harness.routeNativeElement!;
    expect(tela.querySelector('h1')?.textContent).toContain('Smash Nobre');
    expect(tela.querySelectorAll('.ingredientes li').length).toBe(5);
    expect(tela.querySelectorAll('app-produto-card').length).toBe(3);
    expect(TestBed.inject(Title).getTitle()).toBe('Smash Nobre · Brasa Nobre');
  });

  it('adiciona ao pedido pela página de detalhes', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/cardapio/fritas-rusticas');
    harness.routeNativeElement!.querySelector<HTMLButtonElement>('.compra button')!.click();
    harness.detectChanges();
    expect(TestBed.inject(CarrinhoService).quantidadeDe('fritas-rusticas')).toBe(1);
    expect(harness.routeNativeElement!.querySelector('.no-pedido')?.textContent).toContain(
      'Você já tem 1 no pedido',
    );
  });

  it('mostra aviso quando o item não existe', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/cardapio/nao-existe');
    expect(harness.routeNativeElement!.querySelector('h1')?.textContent).toContain(
      'Não achamos esse item',
    );
  });
});
