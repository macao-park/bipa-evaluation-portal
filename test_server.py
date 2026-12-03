import secrets
import concurrent.futures, http.cookiejar, json, os, pathlib, socket, subprocess, sys, tempfile, time, urllib.request, urllib.error
ROOT=pathlib.Path(__file__).resolve().parent
TEST_PASSWORDS={str(i):secrets.token_urlsafe(24) for i in range(1,9)}
class Client:
 def __init__(self,base):self.base=base;self.opener=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
 def req(self,path,data=None,header=True):
  h={'Content-Type':'application/json'}
  if header:h['X-BIPA-Request']='1'
  request=urllib.request.Request(self.base+path,data=json.dumps(data).encode() if data is not None else None,headers=h)
  try:r=self.opener.open(request)
  except urllib.error.HTTPError as e:r=e
  return r.status,json.loads(r.read())
def run(base):
 admin=Client(base);a=Client(base);b=Client(base);anon=Client(base)
 assert admin.req('/api/login',{'id':'8','password':TEST_PASSWORDS['8']})[0]==200
 assert a.req('/api/login',{'id':'1','password':'invalid-test-password'})[0]==401
 with concurrent.futures.ThreadPoolExecutor(2) as pool:
  results=list(pool.map(lambda c:c.req('/api/login',{'id':'1','password':TEST_PASSWORDS['1']}),[a,b]))
 assert sorted(r[0] for r in results)==[200,409]
 winner=[a,b][0 if results[0][0]==200 else 1];loser=b if winner is a else a
 assert anon.req('/api/admin/logout',{'id':'1'})[0]==401
 assert winner.req('/api/admin/logout',{'id':'1'})[0]==403
 state=admin.req('/api/state')[1];seat=state['seats'][0];assert seat['busy']
 assert admin.req('/api/admin/logout',{'id':'1','sessionId':seat['sessionId']},header=False)[0]==403
 assert admin.req('/api/admin/logout',{'id':'1','sessionId':seat['sessionId']})[0]==200
 assert winner.req('/api/state')[1]['user'] is None
 assert loser.req('/api/login',{'id':'1','password':TEST_PASSWORDS['1']})[0]==200
 assert admin.req('/api/admin/logout',{'id':'1','sessionId':seat['sessionId']})[0]==409
 state=admin.req('/api/state')[1];settings=state['settings'].copy();settings['name']='설정 동기화 검증';settings['date']='2027-01-22';settings['start']='09:00';settings['end']='12:00'
 assert winner.req('/api/admin/settings',{'settings':settings,'revision':state['revision']})[0]==401
 assert loser.req('/api/admin/settings',{'settings':settings,'revision':state['revision']})[0]==403
 assert admin.req('/api/admin/settings',{'settings':settings,'revision':state['revision']})[0]==200
 assert loser.req('/api/state')[1]['settings']['name']==settings['name']
 assert admin.req('/api/admin/settings',{'settings':settings,'revision':state['revision']})[0]==409
 settings['end']='08:00';assert admin.req('/api/admin/settings',{'settings':settings,'revision':state['revision']+1})[0]==400
 assert loser.req('/api/logout',{})[0]==200;assert not anon.req('/api/state')[1]['seats'][0]['busy']
 assert admin.req('/api/logout',{})[0]==200
 print('PASS: concurrent lock, numeric login, role authorization, CSRF, revocation, stale-session guard, settings sync, validation, revision conflict, logout')
if __name__=='__main__':
 with tempfile.TemporaryDirectory() as tmp:
  with socket.socket() as sock:sock.bind(('127.0.0.1',0));port=sock.getsockname()[1]
  env=dict(os.environ,BIPA_DB=tmp+'/test.sqlite3',BIPA_PASSWORDS_JSON=json.dumps(TEST_PASSWORDS));process=subprocess.Popen([sys.executable,str(ROOT/'server.py'),'--host','127.0.0.1','--port',str(port)],env=env,stdout=subprocess.PIPE)
  try:
   assert process.stdout.readline();base=f'http://127.0.0.1:{port}';run(base)
   if len(sys.argv)>1:subprocess.run(['node',sys.argv[1]],env=dict(os.environ,API_URL=base),check=True)
  finally:process.terminate();process.wait()
