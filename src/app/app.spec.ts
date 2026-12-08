import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';

describe('App', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes), provideHttpClient()],
    }).compileComponents();
  });

  it('mostra o título principal e o cardápio', async () => {
    const fixture = TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl('/');
    await fixture.whenStable();
    const tela = fixture.nativeElement as HTMLElement;
    expect(tela.querySelector('h1')?.textContent).toContain('merece cerimônia');
    expect(tela.querySelectorAll('app-produto-card').length).toBe(8);
  });

  it('troca de categoria ao clicar na aba', async () => {
    const fixture = TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl('/');
    await fixture.whenStable();
    const tela = fixture.nativeElement as HTMLElement;
    const abas = tela.querySelectorAll<HTMLButtonElement>('.aba');
    abas[2].click();
    await fixture.whenStable();
    const nomes = [...tela.querySelectorAll('app-produto-card h3')].map((h) => h.textContent);
    expect(nomes).toEqual(['Fritas da Casa', 'Fritas Rústicas']);
  });

  it('adiciona ao pedido e mostra a quantidade no botão do topo', async () => {
    const fixture = TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl('/');
    await fixture.whenStable();
    const tela = fixture.nativeElement as HTMLElement;
    tela.querySelector<HTMLButtonElement>('.adicionar')!.click();
    tela.querySelector<HTMLButtonElement>('.adicionar')!.click();
    await fixture.whenStable();
    expect(tela.querySelector('.botao-carrinho b')?.textContent?.trim()).toBe('2');
  });

  it('o nome do lanche leva para a página de detalhes', async () => {
    const fixture = TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl('/');
    await fixture.whenStable();
    const link = (fixture.nativeElement as HTMLElement).querySelector('app-produto-card h3 a');
    expect(link?.getAttribute('href')).toBe('/cardapio/smash-nobre');
  });

  it('o card vira "− quantidade +" e dá para tirar sem abrir o carrinho', async () => {
    const fixture = TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl('/');
    await fixture.whenStable();
    const card = (fixture.nativeElement as HTMLElement).querySelector('app-produto-card')!;
    expect(card.querySelector('.menos')).toBeNull();

    card.querySelector<HTMLButtonElement>('.adicionar')!.click();
    card.querySelector<HTMLButtonElement>('.adicionar')!.click();
    await fixture.whenStable();
    expect(card.querySelector('.qtd')?.textContent?.trim()).toBe('2');

    card.querySelector<HTMLButtonElement>('.menos')!.click();
    await fixture.whenStable();
    expect(card.querySelector('.qtd')?.textContent?.trim()).toBe('1');

    card.querySelector<HTMLButtonElement>('.menos')!.click();
    await fixture.whenStable();
    expect(card.querySelector('.menos')).toBeNull();
    expect(document.activeElement).toBe(card.querySelector('.adicionar'));
  });
});
