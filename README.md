# Brasa Nobre 🔥

Site de uma **hamburgueria artesanal fictícia**, feito em **Angular** como projeto de portfólio.

O cliente navega pelo cardápio, monta o pedido no carrinho e, no final, o site abre o
**WhatsApp com a mensagem do pedido já escrita** (itens, total, endereço e forma de pagamento).

**Ver online:** https://carlosdanidev.github.io/brasa-nobre/

![Página inicial da Brasa Nobre](docs/preview.webp)

![Carrinho com o pedido](docs/carrinho.webp)

## O que tem no projeto

- Cardápio com abas (Burgers, Combos, Acompanhamentos, Bebidas, Todos) que funcionam com as setas do teclado
- Busca no cardápio: procura no nome, descrição e ingredientes, sem ligar para acentos
- Botão **Esvaziar carrinho** (com confirmação) para tirar tudo de uma vez
- Selo **Aberto agora / Fechado** calculado pelo horário (terça a domingo, 18h às 23h30). Os pedidos só são aceitos de 17h30 (meia hora antes de abrir) até 23h30; fora disso o botão de enviar fica travado e o carrinho avisa quando os pedidos voltam
- Página própria para cada item (ex: `/cardapio/smash-nobre`), com ingredientes e sugestões de "Combina com". Usa o **Router** do Angular com carregamento sob demanda (lazy loading)
- Personalização do lanche: ponto da carne e adicionais que mudam o preço. O mesmo lanche com escolhas diferentes vira outra linha no carrinho, e as escolhas vão na mensagem do WhatsApp
- Carrinho lateral: aumentar, diminuir e remover itens
- Pedido salvo no navegador (`localStorage`): se a pessoa fechar a aba, o pedido continua lá
- Formulário com validação: entrega (rua, número e bairro, taxa fixa para a cidade) ou retirada, nome, pagamento (Pix, cartão ou dinheiro com troco) e observação
- Atalhos de troco (R$ 60, R$ 100...) e aviso se o troco for menor que o total
- Sugestão no carrinho: batata quando o pedido só tem lanche, e bebida quando ainda não tem nada para beber
- Tela de revisão: mostra a mensagem exata antes de abrir o WhatsApp
- Lembra nome e endereço para o próximo pedido (com opção de não lembrar) e botão **Pedir de novo** com o último pedido
- Mensagem montada e enviada para o WhatsApp (`wa.me`)
- **Acompanhamento do pedido**: ao confirmar, o pedido é salvo no banco (Supabase), ganha um número (#0042) e um link `/pedido/:id` que vai junto na mensagem do WhatsApp. A página mostra cada passo (recebido, em preparo, saiu para entrega, entregue) e atualiza sozinha, ao vivo (Supabase Realtime). Se o banco cair, o pedido segue só pelo WhatsApp
- **Painel da cozinha** (`/cozinha`, com login): a equipe vê os pedidos do dia em colunas, recebe os novos na hora e avança o status com um toque
- Layout responsivo (pensado primeiro para celular)
- Fontes servidas pelo próprio site (`@fontsource`) e imagens com `NgOptimizedImage`
- Animações suaves que respeitam a opção do sistema "reduzir movimento" (`prefers-reduced-motion`)
- Testes automatizados com Vitest e deploy automático no GitHub Pages com GitHub Actions

## Tecnologias

- Angular 22 (componentes standalone, **signals**, `@if` / `@for`)
- Reactive Forms
- Angular Router
- TypeScript
- CSS puro (sem framework de UI)
- Supabase (Postgres, Auth, Realtime) com regras de acesso no banco (RLS)
- Vitest
- GitHub Actions + GitHub Pages

## Como a pasta está organizada

```
src/app/
├── components/      # topo, hero, cardápio, card do produto, carrinho, aviso, rodapé
├── data/            # cardapio.ts: lista de produtos e preços
├── pages/           # inicio, produto-detalhe, acompanhar e cozinha (uma por rota)
├── directives/      # revelar: animação quando a seção aparece na tela
├── models/          # tipos Produto e ItemCarrinho
├── services/        # carrinho.service.ts: estado do carrinho com signals
└── utils/           # pedido, personalizacao e sugestoes: funções puras e testadas
```

### Banco de pedidos (Supabase)

As tabelas e regras ficam em `supabase/migrations/0001_pedidos.sql`. O cliente (sem login) só consegue
**criar** um pedido (e só no horário de pedidos) e **ler um pedido pelo id do link**, sem endereço.
Listar e mudar pedidos só é possível para quem está logado e cadastrado na tabela `equipe`.
O endereço e a chave pública ficam em `src/app/supabase.config.ts`; com eles vazios o site funciona só com o WhatsApp.

Para trocar o número do WhatsApp, edite `WHATSAPP_NUMERO` em `src/app/utils/pedido.ts`.
Para mudar lanches e preços, edite `src/app/data/cardapio.ts`.

## Rodando no computador

```bash
npm install
npm start          # abre em http://localhost:4200
npm test           # roda os testes
```

## Créditos

- Fotos: [Unsplash](https://unsplash.com) (uso livre pela licença Unsplash)
- Projeto fictício. "Brasa Nobre" não é uma empresa real.

Feito por [Carlos Daniel](https://github.com/CarlosdaniDev).
