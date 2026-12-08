import { Routes } from '@angular/router';
import { Inicio } from './pages/inicio/inicio';

export const routes: Routes = [
  { path: '', component: Inicio, title: 'Brasa Nobre · Hamburgueria artesanal' },
  {
    // Ex: /cardapio/smash-nobre. O ":id" chega no componente como input (withComponentInputBinding).
    path: 'cardapio/:id',
    // Carregada só quando alguém abre um produto (lazy loading): a página inicial fica mais leve.
    loadComponent: () =>
      import('./pages/produto-detalhe/produto-detalhe').then((m) => m.ProdutoDetalhe),
  },
  { path: '**', redirectTo: '' },
];
