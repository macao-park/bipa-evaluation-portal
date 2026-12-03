#!/usr/bin/env python3
"""BIPA portal: Python 3 standard library only. Run: python server.py --port 3000."""
import argparse, datetime, hashlib, hmac, json, os, secrets, sqlite3, time
from http.cookies import SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
ROOT=Path(__file__).resolve().parent
DB=Path(os.environ.get('BIPA_DB',str(ROOT/'data'/'portal.sqlite3')))
LEASE=180
PASSWORDS={}
def load_passwords():
 global PASSWORDS
 try:
  values=json.loads(os.environ.get('BIPA_PASSWORDS_JSON','{}'))
  if not isinstance(values,dict) or set(values)!=set('12345678') or any(not isinstance(v,str) or not v for v in values.values()):raise ValueError()
 except (ValueError,TypeError):
  raise SystemExit('Set BIPA_PASSWORDS_JSON securely with a nonempty password for every account ID.')
 PASSWORDS=values
DEFAULT={'name':'2026 성장형 AI·신기술 글로벌 영상 콘텐츠 제작지원 중간평가','date':'2026-09-17','start':'13:00','end':'17:45','companies':['기업'+str(i) for i in range(1,8)]}
def connect():
 c=sqlite3.connect(DB,timeout=10);c.row_factory=sqlite3.Row;return c
def initialize():
 DB.parent.mkdir(parents=True,exist_ok=True)
 with connect() as c:
  c.executescript('CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, public_id TEXT NOT NULL, user_id TEXT NOT NULL, expires REAL NOT NULL); CREATE UNIQUE INDEX IF NOT EXISTS one_seat ON sessions(user_id) WHERE user_id != "8"; CREATE TABLE IF NOT EXISTS settings (id INTEGER PRIMARY KEY CHECK(id=1), value TEXT NOT NULL, revision INTEGER NOT NULL);')
  c.execute('INSERT OR IGNORE INTO settings VALUES(1,?,1)',(json.dumps(DEFAULT,ensure_ascii=False),))
def validate_settings(s):
 if not isinstance(s,dict):raise ValueError('설정 형식이 올바르지 않습니다.')
 name=str(s.get('name','')).strip()
 if not name or len(name)>200:raise ValueError('평가명을 1~200자로 입력해주세요.')
 date=datetime.date.fromisoformat(s.get('date',''))
 start=datetime.time.fromisoformat(s.get('start',''));end=datetime.time.fromisoformat(s.get('end',''))
 if start>=end:raise ValueError('종료 시간은 시작 시간 이후여야 합니다.')
 companies=s.get('companies')
 if not isinstance(companies,list) or len(companies)!=7 or any(not isinstance(x,str) or not x.strip() or len(x)>100 for x in companies):raise ValueError('기업명 7개를 입력해주세요.')
 return dict(name=name,date=date.isoformat(),start=start.strftime('%H:%M'),end=end.strftime('%H:%M'),companies=[x.strip() for x in companies])
class Handler(BaseHTTPRequestHandler):
 def log_message(self,fmt,*args):pass # Do not log cookies, passwords, or form bodies.
 def reply(self,status,data,cookie=None):
  body=json.dumps(data,ensure_ascii=False).encode();self.send_response(status)
  self.send_header('Content-Type','application/json; charset=utf-8');self.send_header('Cache-Control','no-store');self.send_header('X-Content-Type-Options','nosniff')
  if cookie:self.send_header('Set-Cookie',cookie)
  self.send_header('Content-Length',str(len(body)));self.end_headers();self.wfile.write(body)
 def token(self):
  try:
   cookie=SimpleCookie(self.headers.get('Cookie',''));raw=cookie.get('bipa_session');return hashlib.sha256(raw.value.encode()).hexdigest() if raw else ''
  except Exception:return ''
 def cookie(self,value):
  secure='; Secure' if os.environ.get('BIPA_COOKIE_SECURE')=='1' else ''
  return f'bipa_session={value}; Path=/; HttpOnly; SameSite=Strict'+secure+('' if value else '; Max-Age=0')
 def snapshot(self,c,session):
  row=c.execute('SELECT value,revision FROM settings WHERE id=1').fetchone();active=c.execute('SELECT * FROM sessions WHERE user_id!="8"').fetchall();by_id={r['user_id']:r for r in active};admin=session and session['user_id']=='8'
  seats=[]
  for i in range(1,8):
   r=by_id.get(str(i));seat={'id':str(i),'busy':r is not None}
   if r and admin:seat['sessionId']=r['public_id']
   seats.append(seat)
  return {'user':({'id':session['user_id'],'role':'admin' if session['user_id']=='8' else 'evaluator'} if session else None),'seats':seats,'settings':json.loads(row['value']),'revision':row['revision']}
 def do_GET(self):
  path=urlsplit(self.path).path
  if path=='/healthz':return self.reply(200,{'ok':True})
  if path=='/api/state':
   with connect() as c:
    c.execute('DELETE FROM sessions WHERE expires<=?',(time.time(),));session=c.execute('SELECT * FROM sessions WHERE token=?',(self.token(),)).fetchone()
    if session:c.execute('UPDATE sessions SET expires=? WHERE token=?',(time.time()+LEASE,self.token()))
    data=self.snapshot(c,session)
   return self.reply(200,data)
  if path in ('/','/index.html'):
   body=(ROOT/'public'/'index.html').read_bytes();self.send_response(200);self.send_header('Content-Type','text/html; charset=utf-8');self.send_header('Cache-Control','no-store');self.send_header('X-Content-Type-Options','nosniff');self.send_header('Content-Length',str(len(body)));self.end_headers();self.wfile.write(body);return
  self.reply(404,{'error':'찾을 수 없습니다.'})
 def do_POST(self):
  # A custom same-origin header prevents form CSRF; no CORS access is granted.
  origin=self.headers.get('Origin');host=self.headers.get('Host')
  if self.headers.get('X-BIPA-Request')!='1' or (origin and urlsplit(origin).netloc!=host):return self.reply(403,{'error':'허용되지 않은 요청입니다.'})
  try:
   length=int(self.headers.get('Content-Length','0'))
   if not 0<length<=16384:raise ValueError()
   data=json.loads(self.rfile.read(length))
   if not isinstance(data,dict):raise ValueError()
  except Exception:return self.reply(400,{'error':'잘못된 요청입니다.'})
  path=urlsplit(self.path).path
  with connect() as c:
   c.execute('BEGIN IMMEDIATE');c.execute('DELETE FROM sessions WHERE expires<=?',(time.time(),));session=c.execute('SELECT * FROM sessions WHERE token=?',(self.token(),)).fetchone()
   if path=='/api/login':
    uid=str(data.get('id',''));pw=str(data.get('password',''))
    if uid not in list('12345678') or not hmac.compare_digest(pw.encode(),PASSWORDS.get(uid,'').encode()):return self.reply(401,{'error':'아이디 또는 비밀번호가 올바르지 않습니다.'})
    if session:return self.reply(409,{'error':'현재 브라우저에서 먼저 로그아웃해주세요.'})
    if uid!='8' and c.execute('SELECT 1 FROM sessions WHERE user_id=?',(uid,)).fetchone():return self.reply(409,{'error':'로그인중인 평가위원 자리입니다.'})
    token=secrets.token_urlsafe(32);digest=hashlib.sha256(token.encode()).hexdigest();c.execute('INSERT INTO sessions VALUES(?,?,?,?)',(digest,secrets.token_urlsafe(12),uid,time.time()+LEASE));session=c.execute('SELECT * FROM sessions WHERE token=?',(digest,)).fetchone();result=self.snapshot(c,session);c.commit();return self.reply(200,result,self.cookie(token))
   if path=='/api/logout':
    c.execute('DELETE FROM sessions WHERE token=?',(self.token(),));c.commit();return self.reply(200,{'ok':True},self.cookie(''))
   if not session:return self.reply(401,{'error':'로그인이 만료되었습니다.'})
   if session['user_id']!='8':return self.reply(403,{'error':'관리자만 사용할 수 있습니다.'})
   if path=='/api/admin/logout':
    uid=str(data.get('id',''));sid=str(data.get('sessionId',''))
    if uid not in list('1234567'):return self.reply(400,{'error':'평가위원 자리를 선택해주세요.'})
    cur=c.execute('DELETE FROM sessions WHERE user_id=? AND public_id=?',(uid,sid))
    if not cur.rowcount:return self.reply(409,{'error':'로그인 상태가 변경되었습니다. 목록을 확인해주세요.'})
   elif path=='/api/admin/settings':
    try:settings=validate_settings(data.get('settings'))
    except (ValueError,TypeError) as exc:return self.reply(400,{'error':str(exc) or '날짜와 시간을 확인해주세요.'})
    cur=c.execute('UPDATE settings SET value=?,revision=revision+1 WHERE id=1 AND revision=?',(json.dumps(settings,ensure_ascii=False),data.get('revision')))
    if not cur.rowcount:return self.reply(409,{'error':'다른 관리자가 설정을 변경했습니다. 새로 불러온 값을 확인해주세요.'})
   else:return self.reply(404,{'error':'찾을 수 없습니다.'})
   result=self.snapshot(c,session);c.commit();return self.reply(200,result)
if __name__=='__main__':
 parser=argparse.ArgumentParser();parser.add_argument('--port',type=int,default=int(os.environ.get('PORT','3000')));parser.add_argument('--host',default='0.0.0.0');args=parser.parse_args();load_passwords();initialize();print(f'BIPA portal listening on {args.host}:{args.port}',flush=True);ThreadingHTTPServer((args.host,args.port),Handler).serve_forever()
