import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Cardapio } from './cardapio';

describe('Cardapio: abas e busca', () => {
  async function abrir() {
    TestBed.configureTestingModule({ imports: [Cardapio], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(Cardapio);
    await fixture.whenStable();
    return { fixture, tela: fixture.nativeElement as HTMLElement };
  }
  const nomes = (tela: HTMLElement) =>
    [...tela.querySelectorAll('app-produto-card h3')].map((h) => h.textContent?.trim());

  it('setas do teclado trocam de aba e levam o foco junto', async () => {
    const { fixture, tela } = await abrir();
    const abas = () => [...tela.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
    abas()[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    await fixture.whenStable();
    expect(abas()[1].getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(abas()[1]);

    // Da primeira aba, seta para a esquerda vai para a última ("Todos").
    abas()[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'Home' }));
    abas()[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
    await fixture.whenStable();
    expect(abas().at(-1)!.getAttribute('aria-selected')).toBe('true');
    expect(
      abas()
        .map((a) => a.tabIndex)
        .filter((t) => t === 0),
    ).toHaveLength(1);
  });

  it('busca em todo o cardápio e avisa quando não acha', async () => {
    const { fixture, tela } = await abrir();
    const busca = tela.querySelector<HTMLInputElement>('input[type="search"]')!;
    busca.value = 'batata';
    busca.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(nomes(tela)).toContain('Fritas da Casa');
    expect(tela.querySelector('.resultado')?.textContent).toContain('para "batata"');

    busca.value = 'pizza';
    busca.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(nomes(tela)).toEqual([]);
    expect(tela.querySelector('.resultado')?.textContent).toContain('Nada encontrado');
  });
});
