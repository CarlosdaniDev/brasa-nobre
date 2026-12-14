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
- Vitest
- GitHub Actions + GitHub Pages

## Como a pasta está organizada

```
src/app/
├── components/      # topo, hero, cardápio, card do produto, carrinho, aviso, rodapé
├── data/            # cardapio.ts: lista de produtos e preços
├── pages/           # inicio e produto-detalhe (uma por rota)
├── directives/      # revelar: animação quando a seção aparece na tela
├── models/          # tipos Produto e ItemCarrinho
├── services/        # carrinho.service.ts: estado do carrinho com signals
└── utils/           # pedido, personalizacao e sugestoes: funções puras e testadas
```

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
