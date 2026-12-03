"""Disposable PostgreSQL integration tests; never use a production container."""
import concurrent.futures, json, pathlib, secrets, subprocess
CONTAINER='bipa-static-test'
def sql(statement):
 p=subprocess.run(['docker','--host=unix:///var/run/docker.sock','exec','-i',CONTAINER,'psql','-U','postgres','-Atq','-v','ON_ERROR_STOP=1'],input=statement,text=True,capture_output=True)
 if p.returncode: raise RuntimeError(p.stderr)
 return p.stdout.strip()
def literal(value):return "'"+value.replace("'","''")+"'"
def rpc(action,token='',**payload):
 return json.loads(sql('set role anon; select public.bipa_request('+','.join(map(literal,[action,token,json.dumps(payload)]))+');'))
sql('drop schema if exists bipa_private cascade; drop function if exists public.bipa_request(text,text,jsonb); do $$ begin create role anon; exception when duplicate_object then null; end $$; do $$ begin create role authenticated; exception when duplicate_object then null; end $$;')
sql(pathlib.Path('supabase/schema.sql').read_text())
pw={str(i):str(secrets.randbelow(10**14)+10**14) for i in range(1,9)}
for uid,password in pw.items():sql(f"insert into bipa_private.accounts(id,password_hash) values ({literal(uid)},extensions.crypt({literal(password)},extensions.gen_salt('bf')));")
assert rpc('state')['user'] is None
assert rpc('login',id='1',password='incorrect')['status']==401
with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
 claims=list(pool.map(lambda _:rpc('login',id='1',password=pw['1']),range(8)))
assert sum('token' in x for x in claims)==1
assert sum(x.get('status')==409 for x in claims)==7
reviewer=next(x for x in claims if 'token' in x)
assert rpc('state')['seats'][0]=={'id':'1','busy':True}
assert rpc('force_logout',reviewer['token'],id='1')['status']==403
admin=rpc('login',id='8',password=pw['8'])
assert rpc('force_logout',admin['token'],id='1',sessionId='stale')['status']==409
rpc('force_logout',admin['token'],id='1',sessionId=admin['seats'][0]['sessionId'])
assert rpc('state',reviewer['token'])['user'] is None
new=rpc('login',id='1',password=pw['1'])
assert 'token' in new
assert rpc('force_logout',admin['token'],id='1',sessionId=admin['seats'][0]['sessionId'])['status']==409
cfg=admin['settings'];cfg['name']='동기화 검증';cfg['date']='2026-12-03'
saved=rpc('settings',admin['token'],settings=cfg,revision=admin['revision'])
assert saved['revision']==admin['revision']+1
assert rpc('state',new['token'])['settings']['name']=='동기화 검증'
assert rpc('settings',admin['token'],settings=cfg,revision=admin['revision'])['status']==409
cfg['date']='2026-99-99'
assert rpc('settings',admin['token'],settings=cfg,revision=saved['revision'])['status']==400
rpc('logout',new['token']);assert not rpc('state')['seats'][0]['busy']
exp=rpc('login',id='2',password=pw['2'])
sql("update bipa_private.sessions set expires=now()-interval '1 second' where user_id='2'")
assert rpc('state',exp['token'])['user'] is None
try:sql('set role anon; select * from bipa_private.accounts;')
except RuntimeError:pass
else:raise AssertionError('private account table exposed')
print('PASS: atomic concurrent claims, private tables, admin authorization, stale-session guard, revocation, settings validation/revisions, logout and expiry')
