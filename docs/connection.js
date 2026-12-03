/* Shared seat authority lives in PostgreSQL, not browser-local storage. */
(() => {
  let token = '';
  try { token = sessionStorage.getItem('bipa-session') || ''; } catch (_) {}
  const actions = {'/api/state':'state','/api/login':'login','/api/logout':'logout','/api/admin/logout':'force_logout','/api/admin/settings':'settings'};
  window.bipaRequest = async (path, body = {}) => {
    const config = window.BIPA_CONFIG || {};
    if (!config.url || !config.publicKey) throw new Error('공유 저장소 연결 준비 중입니다. 관리자에게 연결 설정을 요청해주세요.');
    const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 12000);
    try {
      const response = await fetch(config.url.replace(/\/$/, '') + '/rest/v1/rpc/bipa_request', {
        method:'POST', cache:'no-store', signal:controller.signal,
        headers:{'Content-Type':'application/json', apikey:config.publicKey},
        body:JSON.stringify({action:actions[path], session_token:token, payload:body})
      });
      const data = await response.json();
      if (!response.ok || data.error) {
        const error = new Error(data.error || '공유 저장소 요청에 실패했습니다.');
        error.status = data.status || response.status; throw error;
      }
      if (Object.hasOwn(data, 'token')) token = data.token || '';
      else if (Object.hasOwn(data, 'user') && !data.user) token = '';
      try { if (token) sessionStorage.setItem('bipa-session',token); else sessionStorage.removeItem('bipa-session'); } catch (_) {}
      return data;
    } catch (error) {
      if (!error.status) throw new Error('자리 상태를 확인할 수 없습니다. 인터넷 연결을 확인해주세요.');
      throw error;
    } finally { clearTimeout(timer); }
  };
})();
