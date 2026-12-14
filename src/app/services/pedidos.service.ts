import { Injectable, signal } from '@angular/core';
import type { SupabaseClient } from '@supabase/supabase-js';
import { SUPABASE } from '../supabase.config';
import {
  PedidoAcompanhado,
  PedidoCozinha,
  PedidoLembrado,
  StatusPedido,
  esquecerPedido,
  lembrarPedido,
  paraRegistro,
  pedidoLembrado,
} from '../utils/acompanhamento';

/** Resposta de quando o pedido foi salvo. */
export interface PedidoCriado {
  id: string;
  codigo: number;
}

/** Se o banco demorar mais que isso, o pedido segue só pelo WhatsApp. */
const ESPERA_MAXIMA_MS = 5000;

/**
 * Conversa com o banco de pedidos (Supabase).
 *
 * A biblioteca do Supabase só é baixada quando alguém usa (na hora de enviar o pedido,
 * na página de acompanhamento ou na cozinha). Assim a página inicial continua leve.
 */
@Injectable({ providedIn: 'root' })
export class PedidosService {
  /** false quando o banco não foi configurado: o site funciona só com o WhatsApp. */
  readonly disponivel = Boolean(SUPABASE.url && SUPABASE.chave);
  /** E-mail de quem está logado na cozinha, ou null. */
  readonly usuario = signal<string | null>(null);
  /** O último pedido feito neste aparelho (nas últimas 12h), para o atalho "Acompanhar". */
  readonly ultimo = signal<PedidoLembrado | null>(pedidoLembrado());

  private cliente?: Promise<SupabaseClient>;

  private conectar(): Promise<SupabaseClient> {
    this.cliente ??= import('@supabase/supabase-js').then(({ createClient }) => {
      const supabase = createClient(SUPABASE.url, SUPABASE.chave);
      supabase.auth.onAuthStateChange((_evento, sessao) =>
        this.usuario.set(sessao?.user.email ?? null),
      );
      return supabase;
    });
    return this.cliente;
  }

  // ---------- Cliente ----------

  lembrar(pedido: PedidoCriado): void {
    const lembrado = { ...pedido, criadoEm: Date.now() };
    lembrarPedido(lembrado);
    this.ultimo.set(lembrado);
  }

  /** Tira o atalho quando o pedido já foi entregue ou cancelado. */
  esquecer(id: string): void {
    if (this.ultimo()?.id !== id) return;
    esquecerPedido();
    this.ultimo.set(null);
  }

  /** Salva o pedido. Dá erro se o banco não responder ou estiver fora do horário. */
  async criar(dados: ReturnType<typeof paraRegistro>): Promise<PedidoCriado> {
    const supabase = await this.conectar();
    const pedido = supabase.rpc('criar_pedido', { dados }).single<PedidoCriado>();
    const limite = new Promise<never>((_, falhar) =>
      setTimeout(() => falhar(new Error('demorou demais')), ESPERA_MAXIMA_MS),
    );
    const { data, error } = await Promise.race([pedido, limite]);
    if (error || !data) throw error ?? new Error('sem resposta');
    return data;
  }

  /** Busca um pedido pelo id do link. null se não existir. */
  async buscar(id: string): Promise<PedidoAcompanhado | null> {
    const supabase = await this.conectar();
    const { data, error } = await supabase.rpc('acompanhar_pedido', { pedido_id: id });
    if (error) throw error;
    return (data as PedidoAcompanhado | null) ?? null;
  }

  /** Avisa na hora quando a cozinha muda o status. Devolve a função para parar de ouvir. */
  ouvir(id: string, aoMudar: (mudanca: Pick<PedidoAcompanhado, 'status' | 'historico'>) => void) {
    let canal: ReturnType<SupabaseClient['channel']> | undefined;
    let parou = false;
    this.conectar().then((supabase) => {
      if (parou) return;
      canal = supabase
        .channel(`pedido:${id}`)
        .on('broadcast', { event: 'status' }, ({ payload }) => aoMudar(payload))
        .subscribe();
    });
    return () => {
      parou = true;
      if (canal) this.conectar().then((supabase) => supabase.removeChannel(canal!));
    };
  }

  // ---------- Cozinha ----------

  /** Confere se já tem alguém logado neste aparelho. */
  async verificarSessao(): Promise<void> {
    const supabase = await this.conectar();
    const { data } = await supabase.auth.getSession();
    this.usuario.set(data.session?.user.email ?? null);
  }

  async entrar(email: string, senha: string): Promise<void> {
    const supabase = await this.conectar();
    const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
    if (error) throw error;
  }

  async sair(): Promise<void> {
    const supabase = await this.conectar();
    await supabase.auth.signOut();
    this.usuario.set(null);
  }

  /** Só quem foi cadastrado na equipe vê os pedidos (tabela "equipe" no banco). */
  async ehEquipe(): Promise<boolean> {
    const supabase = await this.conectar();
    const { data } = await supabase.rpc('eh_equipe');
    return data === true;
  }

  /** Pedidos das últimas 18 horas (um dia de trabalho), do mais antigo para o mais novo. */
  async pedidosDoDia(): Promise<PedidoCozinha[]> {
    const supabase = await this.conectar();
    const desde = new Date(Date.now() - 18 * 60 * 60 * 1000).toISOString();
    const { data, error } = await supabase
      .from('pedidos')
      .select('*')
      .gte('criado_em', desde)
      .order('criado_em');
    if (error) throw error;
    return data as PedidoCozinha[];
  }

  async mudarStatus(id: string, status: StatusPedido): Promise<void> {
    const supabase = await this.conectar();
    const { error } = await supabase.rpc('mudar_status', { pedido_id: id, novo_status: status });
    if (error) throw error;
  }

  /** Avisa a cozinha de qualquer pedido novo ou alterado. Devolve a função para parar. */
  ouvirCozinha(aoMudar: () => void) {
    let canal: ReturnType<SupabaseClient['channel']> | undefined;
    let parou = false;
    this.conectar().then((supabase) => {
      if (parou) return;
      canal = supabase
        .channel('cozinha')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'pedidos' }, aoMudar)
        .subscribe();
    });
    return () => {
      parou = true;
      if (canal) this.conectar().then((supabase) => supabase.removeChannel(canal!));
    };
  }
}
