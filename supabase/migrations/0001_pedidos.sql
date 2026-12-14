-- Acompanhamento de pedidos da Brasa Nobre.
--
-- Quem pode o quê:
--   * Cliente (anônimo): cria pedido e lê UM pedido pelo id, só pelas funções abaixo.
--     Não consegue listar os pedidos dos outros nem ver o endereço de ninguém.
--   * Cozinha (usuário logado que está na tabela "equipe"): vê os pedidos e muda o status.
--
-- O id do pedido é um uuid aleatório: é ele que vai no link de acompanhamento.

create table public.pedidos (
  id uuid primary key default gen_random_uuid(),
  -- Número curto para falar no balcão e no WhatsApp: #0042.
  codigo integer generated always as identity unique,
  criado_em timestamptz not null default now(),
  status text not null default 'recebido'
    check (status in ('recebido', 'preparo', 'saiu', 'entregue', 'cancelado')),
  -- Hora de cada mudança de status. Ex: {"recebido": "...", "preparo": "..."}.
  historico jsonb not null default '{}'::jsonb,
  nome text not null check (char_length(nome) between 2 and 60),
  entrega text not null check (entrega in ('entrega', 'retirada')),
  endereco text not null default '' check (char_length(endereco) <= 120),
  numero text not null default '' check (char_length(numero) <= 20),
  bairro text not null default '' check (char_length(bairro) <= 60),
  pagamento text not null check (pagamento in ('pix', 'cartao', 'dinheiro')),
  troco text not null default '' check (char_length(troco) <= 20),
  observacao text not null default '' check (char_length(observacao) <= 300),
  -- [{"nome": "Smash Nobre", "quantidade": 2, "detalhes": "Mal passado", "preco": 78}]
  itens jsonb not null check (jsonb_typeof(itens) = 'array' and jsonb_array_length(itens) between 1 and 40),
  subtotal numeric(8, 2) not null check (subtotal >= 0),
  taxa numeric(8, 2) not null check (taxa >= 0),
  total numeric(8, 2) not null check (total >= 0)
);

create index pedidos_criado_em_idx on public.pedidos (criado_em desc);

-- Quem trabalha na cozinha. Só quem está aqui vê e mexe nos pedidos.
create table public.equipe (
  user_id uuid primary key references auth.users (id) on delete cascade
);

alter table public.pedidos enable row level security;
alter table public.equipe enable row level security;

-- Ninguém mexe nas tabelas direto. O resto passa pelas funções.
revoke all on public.pedidos, public.equipe from anon, authenticated;
grant select on public.pedidos to authenticated;

create function public.eh_equipe()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.equipe where user_id = (select auth.uid()));
$$;

create policy "cozinha ve os pedidos" on public.pedidos
  for select to authenticated
  using ((select public.eh_equipe()));

-- Cliente: cria o pedido. Só aceita no horário (terça a domingo, 17h30 às 23h30 de Brasília).
create function public.criar_pedido(dados jsonb)
returns table (id uuid, codigo integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  agora timestamp := now() at time zone 'America/Sao_Paulo';
  minutos integer := extract(hour from agora)::integer * 60 + extract(minute from agora)::integer;
  v_taxa numeric := case when dados ->> 'entrega' = 'entrega' then 7 else 0 end;
  v_subtotal numeric;
begin
  if extract(dow from agora) = 1 or minutos < 17 * 60 + 30 or minutos >= 23 * 60 + 30 then
    raise exception 'fora_do_horario' using errcode = 'P0001';
  end if;

  select coalesce(sum((i ->> 'preco')::numeric), 0) into v_subtotal
  from jsonb_array_elements(dados -> 'itens') as i;

  return query
  insert into public.pedidos as p (
    nome, entrega, endereco, numero, bairro, pagamento, troco, observacao,
    itens, subtotal, taxa, total, historico
  ) values (
    trim(dados ->> 'nome'),
    dados ->> 'entrega',
    coalesce(trim(dados ->> 'endereco'), ''),
    coalesce(trim(dados ->> 'numero'), ''),
    coalesce(trim(dados ->> 'bairro'), ''),
    dados ->> 'pagamento',
    coalesce(trim(dados ->> 'troco'), ''),
    coalesce(trim(dados ->> 'observacao'), ''),
    dados -> 'itens',
    v_subtotal,
    v_taxa,
    v_subtotal + v_taxa,
    jsonb_build_object('recebido', now())
  )
  returning p.id, p.codigo;
end;
$$;

-- Cliente: lê o próprio pedido pelo id do link. Sem endereço e só com o primeiro nome.
create function public.acompanhar_pedido(pedido_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', p.id,
    'codigo', p.codigo,
    'criado_em', p.criado_em,
    'status', p.status,
    'historico', p.historico,
    'nome', split_part(p.nome, ' ', 1),
    'entrega', p.entrega,
    'pagamento', p.pagamento,
    'itens', p.itens,
    'subtotal', p.subtotal,
    'taxa', p.taxa,
    'total', p.total
  )
  from public.pedidos p
  where p.id = pedido_id;
$$;

-- Cozinha: muda o status e guarda a hora da mudança.
create function public.mudar_status(pedido_id uuid, novo_status text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.eh_equipe() then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  update public.pedidos
  set status = novo_status,
      historico = historico || jsonb_build_object(novo_status, now())
  where id = pedido_id;
end;
$$;

-- Avisa a página de acompanhamento na hora (Realtime Broadcast, canal "pedido:<id>").
create function public.avisar_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform realtime.send(
    jsonb_build_object('status', new.status, 'historico', new.historico),
    'status',
    'pedido:' || new.id::text,
    false
  );
  return null;
end;
$$;

create trigger pedidos_avisar_status
  after update of status on public.pedidos
  for each row execute function public.avisar_status();

-- A cozinha recebe os pedidos novos na hora (Realtime, respeitando a política acima).
alter publication supabase_realtime add table public.pedidos;

revoke execute on function public.eh_equipe(), public.criar_pedido(jsonb),
  public.acompanhar_pedido(uuid), public.mudar_status(uuid, text), public.avisar_status()
  from public, anon, authenticated;
grant execute on function public.criar_pedido(jsonb), public.acompanhar_pedido(uuid)
  to anon, authenticated;
grant execute on function public.mudar_status(uuid, text), public.eh_equipe() to authenticated;
