-- sql/ajustes.sql
-- Programação III — IFSul Passo Fundo.
-- Corrige o que o diagnostico.sql marcou como "ajustar". NÃO apaga dados.
-- Pode rodar mais de uma vez: o que já está certo fica como está.
-- Se algo impedir o ajuste, nada é alterado e aparece uma mensagem explicando.
begin;

do $$
declare
    fk record;
    tabela text;
    sequencia text;
    coluna_musica_parte smallint := (select attnum from pg_attribute where attrelid = 'public.partes'::regclass and attname = 'musica_id');
    coluna_id_musica smallint := (select attnum from pg_attribute where attrelid = 'public.musicas'::regclass and attname = 'id');
    coluna_artista_musica smallint := (select attnum from pg_attribute where attrelid = 'public.musicas'::regclass and attname = 'artista_id');
    coluna_id_artista smallint := (select attnum from pg_attribute where attrelid = 'public.artistas'::regclass and attname = 'id');
begin
    -- 1. partes.musica_id → musicas, com on delete cascade
    for fk in
        select conname
        from pg_constraint
        where contype = 'f'
          and conrelid = 'public.partes'::regclass
          and confrelid = 'public.musicas'::regclass
          and conkey = array[coluna_musica_parte] and confkey = array[coluna_id_musica]
          and confdeltype <> 'c'
    loop
        execute format('alter table public.partes drop constraint %I', fk.conname);
        execute format('alter table public.partes add constraint %I foreign key (musica_id) references public.musicas (id) on delete cascade', fk.conname);
        raise notice 'Ligação % refeita com on delete cascade.', fk.conname;
    end loop;

    if not exists (
        select 1 from pg_constraint
        where contype = 'f' and conrelid = 'public.partes'::regclass and confrelid = 'public.musicas'::regclass
          and conkey = array[coluna_musica_parte] and confkey = array[coluna_id_musica]
    ) then
        if exists (select 1 from public.partes p where not exists (select 1 from public.musicas m where m.id = p.musica_id)) then
            raise exception 'Há partes apontando para músicas que não existem. Chamem o professor antes de continuar.';
        end if;
        alter table public.partes add constraint partes_musica_id_fkey
            foreign key (musica_id) references public.musicas (id) on delete cascade;
        raise notice 'Ligação partes_musica_id_fkey criada com on delete cascade.';
    end if;

    -- 2. musicas.artista_id → artistas
    if not exists (
        select 1 from pg_constraint
        where contype = 'f' and conrelid = 'public.musicas'::regclass and confrelid = 'public.artistas'::regclass
          and conkey = array[coluna_artista_musica] and confkey = array[coluna_id_artista]
    ) then
        if exists (select 1 from public.musicas m where not exists (select 1 from public.artistas a where a.id = m.artista_id)) then
            raise exception 'Há músicas apontando para artistas que não existem. Chamem o professor antes de continuar.';
        end if;
        alter table public.musicas add constraint musicas_artista_id_fkey
            foreign key (artista_id) references public.artistas (id);
        raise notice 'Ligação musicas_artista_id_fkey criada.';
    end if;

    -- 3. nome de artista único
    if not exists (
        select 1 from pg_index i
        join pg_attribute a on a.attrelid = i.indrelid and a.attnum = i.indkey[0]
        where i.indrelid = 'public.artistas'::regclass and i.indisunique and i.indisvalid
          and i.indpred is null and i.indnkeyatts = 1 and a.attname = 'nome'
    ) then
        if exists (select nome from public.artistas group by nome having count(*) > 1) then
            raise exception 'Há artistas com o mesmo nome. Vejam no guia, etapa 4B, como encontrar as repetições e chamem o professor.';
        end if;
        alter table public.artistas add constraint artistas_nome_key unique (nome);
        raise notice 'Regra de nome único criada em artistas.nome.';
    end if;

    if not exists (select 1 from pg_constraint where conrelid = 'public.partes'::regclass and conname = 'partes_musica_ordem_key') then
        if exists (select 1 from public.partes group by musica_id, ordem having count(*) > 1) then
            raise exception 'Há trechos com a mesma ordem na mesma música. Confiram essas posições antes de executar o ajuste.';
        end if;
        alter table public.partes add constraint partes_musica_ordem_key unique (musica_id, ordem);
    end if;

    if not exists (select 1 from pg_constraint where conrelid = 'public.partes'::regclass and conname = 'partes_tempo_positivo') then
        alter table public.partes add constraint partes_tempo_positivo check (tempo_espera > 0) not valid;
    end if;
    if not exists (select 1 from public.partes where tempo_espera <= 0) then
        alter table public.partes validate constraint partes_tempo_positivo;
    end if;

    foreach tabela in array array['public.artistas', 'public.musicas', 'public.partes'] loop
        sequencia := pg_get_serial_sequence(tabela, 'id');
        if sequencia is not null then
            execute format('grant usage on sequence %s to service_role', sequencia);
        end if;
    end loop;
end $$;

-- 4. RLS ligado nas três tabelas (sem regras: só a secret key do servidor acessa)
alter table public.artistas enable row level security;
alter table public.musicas enable row level security;
alter table public.partes enable row level security;

grant select, insert on public.artistas, public.partes to service_role;
grant select, insert, update, delete on public.musicas to service_role;
notify pgrst, 'reload schema';

commit;
