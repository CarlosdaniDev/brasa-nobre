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
  {
    // Ex: /pedido/9b1c...: o cliente acompanha o status do pedido ao vivo.
    path: 'pedido/:id',
    title: 'Seu pedido · Brasa Nobre',
    loadComponent: () => import('./pages/acompanhar/acompanhar').then((m) => m.Acompanhar),
  },
  {
    // Painel da equipe (com login): muda o status dos pedidos.
    path: 'cozinha',
    title: 'Cozinha · Brasa Nobre',
    loadComponent: () => import('./pages/cozinha/cozinha').then((m) => m.Cozinha),
  },
  { path: '**', redirectTo: '' },
];
