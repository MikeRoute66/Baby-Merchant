begin;

create table public.leaderboard_scores (
    player_id uuid primary key references auth.users(id) on delete cascade,
    username text not null unique check (username ~ '^[a-z0-9_-]{2,20}$'),
    score double precision not null check (score > 0 and score < 'Infinity'::double precision)
);

alter table public.leaderboard_scores enable row level security;
revoke all on public.leaderboard_scores from public, anon, authenticated;

create function public.top_scores()
returns table (username text, score double precision)
language sql stable security definer
set search_path = ''
as $$
    select s.username, s.score
    from public.leaderboard_scores s
    order by s.score desc, s.username
    limit 100;
$$;

create function public.submit_score(p_score double precision)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
    player uuid := auth.uid();
    player_email text;
begin
    select u.email into player_email from auth.users u
    where u.id = player and u.email_confirmed_at is not null;

    if player_email is null or player_email !~ '^[a-z0-9_-]{2,20}@babymerchant[.]invalid$' then
        raise exception 'Sign in with a Baby Merchant username.' using errcode = '42501';
    end if;
    if p_score is null or not (p_score > 0 and p_score < 'Infinity'::double precision) then
        raise exception 'Score must be a positive finite number.' using errcode = '22023';
    end if;

    insert into public.leaderboard_scores as s (player_id, username, score)
    values (player, split_part(player_email, '@', 1), p_score)
    on conflict (player_id) do update set score = excluded.score
    where s.score < excluded.score;
end;
$$;

revoke all on function public.top_scores() from public, anon, authenticated;
revoke all on function public.submit_score(double precision) from public, anon, authenticated;
grant execute on function public.top_scores() to anon, authenticated;
grant execute on function public.submit_score(double precision) to authenticated;

commit;
