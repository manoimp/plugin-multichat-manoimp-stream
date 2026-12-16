// X (Twitter) — audiência e chat da live pela API oficial (Livestream API + X Activity API)
// Desenvolvido pelo Impstudio através de codificação de IA.
//
// A pessoa cria um app em console.x.com (a API do X é paga por uso, com créditos) e faz o login oficial (OAuth 2.0 PKCE).
//  · audiência: GET /2/broadcasts, campo total_watching da live com state RUNNING
//  · chat: assinatura broadcast.chat (token do usuário) entregue pela conexão contínua /2/activity/stream (Bearer Token do app)
// Para gastar poucos créditos: consulta a cada 60 s ao vivo e a cada 3 min fora do ar; o chat só liga com live no ar.
'use strict';
const crypto = require('crypto');
const API = 'https://api.x.com/2/';
// EM PRODUÇÃO: enquanto for false, nada chama o X (nem login, nem audiência, nem chat) e a doca mostra o aviso.
// Para ligar de novo basta true; chaves já salvas continuam guardadas.
const LIGADO = false;

module.exports = function criarX(ctx) {
  const { cfg, salvarCfg, enviar, novaMsg, esconder, setStatus, log, porta } = ctx;
  const REDIRECT = `http://127.0.0.1:${porta}/auth/x`;
  let login = null;                         // { state, verificador } do login em andamento
  let proxima = 0, ultima = null;           // ritmo das consultas
  let fluxo = null, tent = 0, religar = null, querChat = false;

  const publico = () => ({ emProducao: !LIGADO, temApp: !!cfg.xClientId, conta: cfg.xConta || null, temBearer: !!cfg.xBearer, redirect: REDIRECT });
  const avisar = () => enviar({ tipo: 'x-config', x: publico() });

  function urlLogin() {
    const verificador = crypto.randomBytes(48).toString('base64url');
    login = { state: crypto.randomBytes(16).toString('hex'), verificador };
    return 'https://x.com/i/oauth2/authorize?' + new URLSearchParams({ response_type: 'code', client_id: cfg.xClientId, redirect_uri: REDIRECT,
      scope: 'broadcast.read users.read tweet.read offline.access', state: login.state,
      code_challenge: crypto.createHash('sha256').update(verificador).digest('base64url'), code_challenge_method: 'S256' });
  }
  async function token(params) {
    const h = { 'Content-Type': 'application/x-www-form-urlencoded' };
    if (cfg.xClientSecret) h.Authorization = 'Basic ' + Buffer.from(`${encodeURIComponent(cfg.xClientId)}:${encodeURIComponent(cfg.xClientSecret)}`).toString('base64');
    const r = await fetch(API + 'oauth2/token', { method: 'POST', headers: h, body: new URLSearchParams({ client_id: cfg.xClientId, ...params }) });
    if (!r.ok) throw new Error('o X recusou o acesso (' + r.status + ')');
    const j = await r.json();
    cfg.xUserToken = j.access_token; if (j.refresh_token) cfg.xUserRefresh = j.refresh_token;
    salvarCfg();
  }
  async function pedir(caminho, op = {}, repetiu) {
    const r = await fetch(API + caminho, { ...op, headers: { Authorization: 'Bearer ' + cfg.xUserToken, 'Content-Type': 'application/json' } });
    if (r.status === 401 && !repetiu && cfg.xUserRefresh) {
      await token({ grant_type: 'refresh_token', refresh_token: cfg.xUserRefresh });
      return pedir(caminho, op, true);
    }
    return r;
  }
  const motivo = s => ({ 401: 'login expirou, conecte de novo', 402: 'sem créditos na API do X', 403: 'o app ou a conta não tem acesso às lives', 429: 'muitas consultas, tentando depois' }[s] || 'o X respondeu ' + s);

  async function concluirLogin(code, state) {
    if (!LIGADO) throw new Error('a integração com o X está em produção');
    if (!login || !state || state !== login.state) throw new Error('login fora de ordem: tente de novo pela doca');
    const { verificador } = login; login = null;
    await token({ grant_type: 'authorization_code', code, redirect_uri: REDIRECT, code_verifier: verificador });
    const r = await pedir('users/me');
    const u = r.ok && (await r.json()).data;
    if (!u) throw new Error(motivo(r.status));
    cfg.xConta = { id: u.id, login: u.username, nome: u.name }; salvarCfg();
    proxima = 0; avisar(); setStatus('x', 'conectado: @' + u.username);
    return '@' + u.username;
  }
  function desconectar() {
    cfg.xUserToken = ''; cfg.xUserRefresh = ''; cfg.xConta = null; ultima = null; salvarCfg();
    desligarChat(); avisar(); setStatus('x', 'desligado');
  }

  async function audiencia() {              // chamada a cada 30 s pelo servidor; respeita o ritmo próprio
    if (!LIGADO || !cfg.xConta || !cfg.xUserToken) { ultima = null; return null; }
    if (Date.now() < proxima) return ultima;
    proxima = Date.now() + 180000;
    const r = await pedir('broadcasts?max_results=10&broadcast.fields=id,state,total_watching');
    if (!r.ok) { ultima = null; setStatus('x', 'erro: ' + motivo(r.status)); throw new Error(motivo(r.status)); }
    const noAr = ((await r.json()).data || []).filter(b => b.state === 'RUNNING');
    if (noAr.length) { proxima = Date.now() + 55000; ultima = noAr.reduce((s, b) => s + (Number(b.total_watching) || 0), 0); ligarChat(); }
    else { ultima = 'off'; desligarChat(); setStatus('x', 'conectado: @' + cfg.xConta.login + ' (sem live agora)'); }
    return ultima;
  }

  // ------------------------------------------------------------ chat
  async function assinar(tipo) {            // repetir a mesma assinatura só renova
    const r = await pedir('activity/subscriptions', { method: 'POST',
      body: JSON.stringify({ event_type: tipo, filter: { user_id: cfg.xConta.id }, tag: 'multichat' }) });
    if (!r.ok && r.status !== 409) throw new Error(motivo(r.status));
  }
  function evento(d) {
    const p = d && d.payload; if (!p) return;
    if (d.event_type === 'broadcast.chat' && p.message) {
      const a = (p.author && p.author.data) || {};
      novaMsg({ id: 'x-' + p.message_id, plat: 'x', tipo: 'msg', user: a.name || a.username || 'X', login: a.username,
        papel: { mod: !!p.is_moderator, membro: !!p.is_subscriber, dono: a.id === cfg.xConta?.id }, partes: [{ t: 'texto', v: String(p.message) }] });
    } else if (d.event_type === 'broadcast.chat.remove') esconder(m => m.id === 'x-' + p.message_id);
  }
  async function ligarChat() {
    if (querChat) return;
    querChat = true;
    if (!cfg.xBearer) { setStatus('x', 'conectado: ao vivo (chat: falta o Bearer Token)'); return; }
    ouvir();
  }
  async function ouvir() {
    clearTimeout(religar);
    const corte = fluxo = new AbortController();
    try {
      await assinar('broadcast.chat'); await assinar('broadcast.chat.remove');
      const r = await fetch(API + 'activity/stream', { headers: { Authorization: 'Bearer ' + cfg.xBearer }, signal: corte.signal });
      if (!r.ok) throw new Error(motivo(r.status));
      tent = 0; setStatus('x', 'conectado: ao vivo com chat');
      let resto = ''; const dec = new TextDecoder();
      for await (const parte of r.body) {
        resto += dec.decode(parte, { stream: true });
        const linhas = resto.split('\n'); resto = linhas.pop();
        for (const l of linhas) if (l.trim()) { try { evento(JSON.parse(l).data); } catch {} }
      }
    } catch (e) { if (!corte.signal.aborted) { log('X chat:', e.message); setStatus('x', 'conectado: ao vivo (chat: ' + e.message + ')'); } }
    if (querChat && fluxo === corte) religar = setTimeout(ouvir, Math.min(300000, 15000 * 2 ** tent++));
  }
  function desligarChat() { querChat = false; clearTimeout(religar); if (fluxo) fluxo.abort(); fluxo = null; tent = 0; }
  function mudouConfig() { desligarChat(); proxima = 0; avisar(); }

  if (LIGADO && cfg.xConta) setStatus('x', 'conectado: @' + cfg.xConta.login);
  return { LIGADO, publico, urlLogin, concluirLogin, desconectar, audiencia, mudouConfig, evento, REDIRECT };
};
