-- Gives Cove its own schema and login in a database that other apps use too.
--
-- Run this once in the SQL editor of Supabase, before the first deploy. It only adds things, and
-- stops without changing anything when the schema or the login already exists.
--
-- The result shows the password once. Copy it to DB_PASSWORD on Render.
--
-- Do not add the schema to the exposed schemas of the Data API. Cove does not use that API.

-- Cove searches with this extension. It stays where it is if another app already added it.
create extension if not exists pg_trgm with schema extensions;

create temporary table new_login (username text, password text);

do $$
declare
    new_password text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
    extension_schema text;
begin
    if exists (select from pg_roles where rolname = 'rss_reader') then
        raise exception 'The login rss_reader already exists.';
    end if;

    if exists (select from pg_namespace where nspname = 'rss_reader') then
        raise exception 'The schema rss_reader already exists.';
    end if;

    execute format('create role rss_reader login password %L', new_password);

    -- Lets you see the tables of Cove in the dashboard. It gives Cove nothing.
    execute format('grant rss_reader to %I', current_user);

    create schema rss_reader authorization rss_reader;

    select nspname into extension_schema
    from pg_extension
    join pg_namespace on pg_namespace.oid = extnamespace
    where extname = 'pg_trgm';

    execute format('grant usage on schema %I to rss_reader', extension_schema);

    insert into new_login values ('rss_reader', new_password);
end
$$;

delete from new_login returning username, password;
