/**
 * Banco de dados dos pedidos (Supabase).
 *
 * A chave abaixo é a "publishable" (pública): ela pode ficar no site.
 * Quem protege os dados são as regras do banco (supabase/migrations/0001_pedidos.sql):
 * com essa chave dá só para criar um pedido e ler um pedido pelo link.
 *
 * Se url ficar vazio, o site continua funcionando só com o WhatsApp.
 */
export const SUPABASE = {
  url: 'https://dpembkbzdbrvollohrzl.supabase.co',
  chave: 'sb_publishable_MpMmZZi6jNmSpe0-mBxu_Q_xhIkAIhI',
};
