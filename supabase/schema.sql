-- Run once in the Supabase SQL editor. No account passwords are shipped here.
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
create schema if not exists bipa_private;
revoke all on schema bipa_private from public, anon, authenticated;
create table if not exists bipa_private.accounts (
 id text primary key check (id in ('1','2','3','4','5','6','7','8')),
 password_hash text not null,
 failures integer not null default 0,
 blocked_until timestamptz
);
create table if not exists bipa_private.sessions (
 token_hash text primary key,
 public_id uuid not null default gen_random_uuid(),
 user_id text not null references bipa_private.accounts(id),
 expires timestamptz not null
);
create unique index if not exists bipa_one_seat on bipa_private.sessions(user_id) where user_id <> '8';
create table if not exists bipa_private.settings (
 id integer primary key check(id=1), value jsonb not null, revision integer not null default 1
);
insert into bipa_private.settings(id,value) values (1,
 '{"name":"2026 성장형 AI·신기술 글로벌 영상 콘텐츠 제작지원 중간평가","date":"2026-09-17","start":"13:00","end":"17:45","companies":["기업1","기업2","기업3","기업4","기업5","기업6","기업7"]}') on conflict do nothing;
alter table bipa_private.accounts enable row level security;
alter table bipa_private.sessions enable row level security;
alter table bipa_private.settings enable row level security;

create or replace function public.bipa_request(action text, session_token text default '', payload jsonb default '{}')
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
 account bipa_private.accounts%rowtype;
 current_session bipa_private.sessions%rowtype;
 cfg bipa_private.settings%rowtype;
 uid text; new_token text; token_digest text; result jsonb; seats jsonb; setting_value jsonb; changed integer;
begin
 if action is null or action not in ('state','login','logout','force_logout','settings') then
  return jsonb_build_object('error','잘못된 요청입니다.','status',400);
 end if;
 if octet_length(coalesce(payload::text,''))>16384 or length(coalesce(session_token,''))>200 then
  return jsonb_build_object('error','요청이 너무 큽니다.','status',400);
 end if;
 -- Serialize all claims and releases. The unique index is a second safeguard.
 perform pg_advisory_xact_lock(73211942);
 delete from bipa_private.sessions where expires <= now();
 token_digest := encode(extensions.digest(coalesce(session_token,''),'sha256'),'hex');
 select * into current_session from bipa_private.sessions where token_hash=token_digest;
 if action='login' then
  if current_session.user_id is not null then
   return jsonb_build_object('error','먼저 로그아웃해주세요.','status',409);
  end if;
  uid := payload->>'id';
  select * into account from bipa_private.accounts where id=uid;
  if account.blocked_until > now() then
   return jsonb_build_object('error','잠시 후 다시 시도해주세요.','status',429);
  end if;
  if account.id is null or coalesce(payload->>'password','')='' or
     extensions.crypt(payload->>'password',account.password_hash) is distinct from account.password_hash then
   update bipa_private.accounts set failures=failures+1,
    blocked_until=case when failures+1>=10 then now()+interval '1 minute' else null end where id=uid;
   return jsonb_build_object('error','아이디 또는 비밀번호가 올바르지 않습니다.','status',401);
  end if;
  update bipa_private.accounts set failures=0,blocked_until=null where id=uid;
  if uid<>'8' and exists(select 1 from bipa_private.sessions where user_id=uid) then
   return jsonb_build_object('error','로그인중인 평가위원 자리입니다.','status',409);
  end if;
  new_token := encode(extensions.gen_random_bytes(32),'hex');
  insert into bipa_private.sessions(token_hash,user_id,expires)
   values(encode(extensions.digest(new_token,'sha256'),'hex'),uid,now()+interval '3 minutes') returning * into current_session;
 elsif action='logout' then
  delete from bipa_private.sessions where token_hash=token_digest;
  return jsonb_build_object('ok',true,'token','');
 elsif action in ('force_logout','settings') then
  if current_session.user_id is distinct from '8' then
   return jsonb_build_object('error','관리자만 사용할 수 있습니다.','status',403);
  end if;
  if action='force_logout' then
   delete from bipa_private.sessions where user_id<>'8' and user_id=payload->>'id' and public_id::text=payload->>'sessionId';
   get diagnostics changed=row_count;
   if changed=0 then return jsonb_build_object('error','로그인 상태가 변경되었습니다. 목록을 확인해주세요.','status',409); end if;
  else
   setting_value := payload->'settings';
   if jsonb_typeof(setting_value) is distinct from 'object' or length(btrim(coalesce(setting_value->>'name',''))) not between 1 and 200
    or coalesce(setting_value->>'date','') !~ '^\d{4}-\d{2}-\d{2}$'
    or coalesce(setting_value->>'start','') !~ '^\d{2}:\d{2}$' or coalesce(setting_value->>'end','') !~ '^\d{2}:\d{2}$'
    or jsonb_typeof(setting_value->'companies') is distinct from 'array' then
    return jsonb_build_object('error','평가 설정을 확인해주세요.','status',400);
   end if;
   begin
    perform (setting_value->>'date')::date;
    if (setting_value->>'start')::time >= (setting_value->>'end')::time then raise exception 'invalid time'; end if;
   exception when others then return jsonb_build_object('error','날짜와 시간을 확인해주세요.','status',400); end;
   if jsonb_array_length(setting_value->'companies')<>7 or exists(select 1 from jsonb_array_elements(setting_value->'companies') x where jsonb_typeof(x)<>'string' or length(btrim(x#>>'{}')) not between 1 and 100) then
    return jsonb_build_object('error','기업명 7개를 입력해주세요.','status',400);
   end if;
   update bipa_private.settings set value=setting_value, revision=revision+1 where id=1 and revision::text=payload->>'revision';
   get diagnostics changed=row_count;
   if changed=0 then return jsonb_build_object('error','다른 관리자가 설정을 변경했습니다.','status',409); end if;
  end if;
 end if;
 if current_session.user_id is not null then
  update bipa_private.sessions set expires=now()+interval '3 minutes' where token_hash=current_session.token_hash;
 end if;
 select * into cfg from bipa_private.settings where id=1;
 select jsonb_agg(jsonb_build_object('id',n::text,'busy',s.user_id is not null) ||
  case when current_session.user_id='8' and s.user_id is not null then jsonb_build_object('sessionId',s.public_id) else '{}'::jsonb end order by n)
 into seats from generate_series(1,7) n left join bipa_private.sessions s on s.user_id=n::text;
 result := jsonb_build_object('user',case when current_session.user_id is null then null else
  jsonb_build_object('id',current_session.user_id,'role',case when current_session.user_id='8' then 'admin' else 'evaluator' end) end,
  'seats',seats,'settings',cfg.value,'revision',cfg.revision);
 if new_token is not null then result := result || jsonb_build_object('token',new_token); end if;
 return result;
end $$;
revoke all on function public.bipa_request(text,text,jsonb) from public;
grant execute on function public.bipa_request(text,text,jsonb) to anon;
