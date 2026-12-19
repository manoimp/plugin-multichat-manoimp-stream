// Impstudio × MULTICHAT — servidor local do plugin do OBS
// Desenvolvido pelo Impstudio através de codificação de IA
// Junta o chat da Twitch, do YouTube e da Kick num formato só e manda em tempo real
// para a doca (controle) e para o overlay (o que aparece na live). Sem dependências: só Node.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');

const DIR = __dirname;
// dentro do OBS o plugin passa --dados <pasta> (config do plugin no AppData); rodando à mão, fica nesta pasta
const iDados = process.argv.indexOf('--dados');
const DADOS = iDados > 0 && process.argv[iDados + 1] ? process.argv[iDados + 1] : DIR;
try { fs.mkdirSync(DADOS, { recursive: true }); } catch {}
const CFG_FILE = path.join(DADOS, 'config.json');
// instalação nova começa sem canais: cada pessoa coloca os seus na engrenagem da doca
const PADRAO = { porta: 8815, twitch: '', youtube: '', kick: '', kickChatroomId: '',
  maxChat: 12,
  // doações (segredos: ficam só neste PC, nunca vão para a doca nem para o overlay)
  streamlabsToken: '', seJwt: '', livepixId: '', livepixSecret: '',
  // audiência (apps oficiais grátis): Twitch Dev e Kick Developer
  twitchClientId: '', twitchClientSecret: '', kickClientId: '', kickClientSecret: '',
  // Jarvimp (bot do chat): desligado até a pessoa ligar
  jarvimpAtivo: false, jarvimpModo: 'bot', jarvimpNome: 'Jarvimp', jarvimpModelo: 'claude-opus-5-5',
  jarvimpComandos: '', jarvimpInfo: '', jarvimpEspera: 20, jarvimpPapo: true, jarvimpRespostas: '',
  anthropicKey: '', twitchUserToken: '', twitchUserRefresh: '',
  // X (Twitter): app de console.x.com
  xClientId: '', xClientSecret: '', xBearer: '', xUserToken: '', xUserRefresh: '' };
const SEGREDOS = ['streamlabsToken', 'seJwt', 'livepixId', 'livepixSecret', 'twitchClientId', 'twitchClientSecret', 'kickClientId', 'kickClientSecret',
  'anthropicKey', 'twitchUserToken', 'twitchUserRefresh', 'xClientId', 'xClientSecret', 'xBearer', 'xUserToken', 'xUserRefresh'];
const SO_SERVIDOR = ['twitchUserToken', 'twitchUserRefresh', 'xUserToken', 'xUserRefresh'];   // nunca vêm da doca (só do login da Twitch)

// aparência (aba Aparência da doca): o padrão é o visual do Mano Imp; cada pessoa muda como quiser
const VISUAL_PADRAO = {
  principal: '#FF0037', textoPrincipal: '#050403', balao: '#F2F2F2', textoBalao: '#050403',
  etiqueta: '#050403', textoEtiqueta: '#F2F2F2', neon: '#FF0037',
  fonteTitulo: 'League Gothic', fonteTexto: 'Poppins', maiusculas: true,
  nickFundo: '#FFE36E', nickTexto: '#050403',          // nome da pessoa: sempre preto no amarelinho (as paletas não mexem)
  tamanhoChat: 100, tamanhoFixada: 100, tamanhoContador: 100, tamanhoJarvimp: 100, cantos: 0,
  chatLado: 'direita', fixadaPosicao: 'baixo',
  nome: '', textoMencao: '@ MARCOU O CANAL' };
const FONTES = ['League Gothic', 'Poppins', 'Arial', 'Segoe UI', 'Impact', 'Bahnschrift', 'Verdana', 'Trebuchet MS', 'Georgia', 'Consolas', 'Comic Sans MS'];
function limparVisual(v) {
  const o = { ...VISUAL_PADRAO };
  if (!v || typeof v !== 'object') return o;
  const cor = c => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c) ? c.toUpperCase() : null;
  const num = (n, a, b) => Number.isFinite(+n) ? Math.min(b, Math.max(a, Math.round(+n))) : null;
  const txt = (t, max) => typeof t === 'string' ? t.replace(/[<>]/g, '').slice(0, max) : null;
  for (const k of ['principal', 'textoPrincipal', 'balao', 'textoBalao', 'etiqueta', 'textoEtiqueta', 'neon', 'nickFundo', 'nickTexto']) o[k] = cor(v[k]) ?? o[k];
  if (FONTES.includes(v.fonteTitulo)) o.fonteTitulo = v.fonteTitulo;
  if (FONTES.includes(v.fonteTexto)) o.fonteTexto = v.fonteTexto;
  if (typeof v.maiusculas === 'boolean') o.maiusculas = v.maiusculas;
  o.tamanhoChat = num(v.tamanhoChat, 60, 250) ?? o.tamanhoChat;
  o.tamanhoFixada = num(v.tamanhoFixada, 50, 150) ?? o.tamanhoFixada;
  o.tamanhoContador = num(v.tamanhoContador, 50, 250) ?? o.tamanhoContador;
  o.tamanhoJarvimp = num(v.tamanhoJarvimp, 50, 250) ?? o.tamanhoJarvimp;
  o.cantos = num(v.cantos, 0, 28) ?? o.cantos;
  if (['direita', 'esquerda'].includes(v.chatLado)) o.chatLado = v.chatLado;
  if (['baixo', 'cima'].includes(v.fixadaPosicao)) o.fixadaPosicao = v.fixadaPosicao;
  o.nome = txt(v.nome, 24) ?? o.nome;
  o.textoMencao = txt(v.textoMencao, 32) || o.textoMencao;
  return o;
}

let cfg = { ...PADRAO };
try { cfg = { ...PADRAO, ...JSON.parse(fs.readFileSync(CFG_FILE, 'utf8')) }; } catch {}
cfg.visual = limparVisual(cfg.visual);
const salvarCfg = () => fs.writeFileSync(CFG_FILE, JSON.stringify(cfg, null, 2));
// o que a doca/overlay podem ver: segredos viram só "tem ou não tem"
function cfgPublica() {
  const c = { ...cfg };
  for (const k of SEGREDOS) c[k] = !!cfg[k];
  return c;
}

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const log = (...a) => console.log(new Date().toLocaleTimeString('pt-BR'), ...a);

// ---------------------------------------------------------------- estado + eventos (SSE)
const msgs = [];            // últimas mensagens (todas as plataformas)
let fixada = null;          // mensagem fixada no overlay
const audiencia = { twitch: null, youtube: null, kick: null, x: null };   // pessoas assistindo agora (null = sem dado / fora do ar)
const status = { twitch: 'desligado', youtube: 'desligado', kick: 'desligado', streamlabs: 'desligado', streamelements: 'desligado', livepix: 'desligado', x: 'desligado' };
const clientes = new Set();

function enviar(ev) {
  const txt = JSON.stringify(ev);
  for (const c of clientes) c.manda(txt);
}
function setStatus(plat, s) { if (status[plat] !== s) { status[plat] = s; enviar({ tipo: 'status', status }); } }

// menção ao canal: @ de qualquer canal configurado (Twitch, YouTube, Kick), com ou sem _ . - (ex.: @mano_imp = @manoimp)
const normaliza = t => String(t || '').toLowerCase().replace(/^@/, '').replace(/^.*\.com\//, '').replace(/[^a-z0-9]/g, '');
function mencionaCanal(texto) {
  const meus = new Set([cfg.twitch, cfg.youtube, cfg.kick, ...(cfg.mencoesExtras || [])].map(normaliza).filter(Boolean));
  for (const m of String(texto || '').matchAll(/@([\p{L}\p{N}_.\-]+)/gu)) if (meus.has(normaliza(m[1]))) return true;
  return false;
}

let seq = 0;
function novaMsg(m) {
  m.id = m.id || `${m.plat}-${Date.now()}-${++seq}`;
  m.ts = Date.now();
  m.texto = m.texto ?? m.partes.filter(p => p.t === 'texto').map(p => p.v).join('').trim();
  if (m.tipo === 'msg' && mencionaCanal(m.texto)) m.mencao = true;
  msgs.push(m);
  if (msgs.length > 300) msgs.shift();
  enviar({ tipo: 'msg', msg: m });
}
function esconder(pred) {
  for (const m of msgs) if (!m.oculta && pred(m)) {
    m.oculta = true; enviar({ tipo: 'esconder', id: m.id });
    if (fixada && fixada.id === m.id) { fixada = null; enviar({ tipo: 'fixar', msg: null }); }
  }
}


// ---------------------------------------------------------------- TWITCH (chat IRC por WebSocket, leitura sem login)
const twitch = { ws: null, tent: 0, timer: null };
function tagsIRC(s) {
  const o = {};
  for (const kv of s.split(';')) {
    const i = kv.indexOf('=');
    o[kv.slice(0, i)] = kv.slice(i + 1).replace(/\\s/g, ' ').replace(/\\:/g, ';').replace(/\\\\/g, '\\');
  }
  return o;
}
function partesTwitch(texto, emotes) {
  const cps = Array.from(texto);
  if (!emotes) return [{ t: 'texto', v: texto }];
  const pos = [];
  for (const grupo of emotes.split('/')) {
    const [id, faixas] = grupo.split(':');
    for (const f of (faixas || '').split(',')) { const [a, b] = f.split('-').map(Number); pos.push({ a, b, id }); }
  }
  pos.sort((x, y) => x.a - y.a);
  const partes = []; let i = 0;
  for (const p of pos) {
    if (p.a > i) partes.push({ t: 'texto', v: cps.slice(i, p.a).join('') });
    partes.push({ t: 'emote', url: `https://static-cdn.jtvnw.net/emoticons/v2/${p.id}/default/dark/2.0`, v: cps.slice(p.a, p.b + 1).join('') });
    i = p.b + 1;
  }
  if (i < cps.length) partes.push({ t: 'texto', v: cps.slice(i).join('') });
  return partes;
}
// Collab (chat compartilhado da Twitch): toda mensagem chega com o canal de origem em source-room-id.
// Guardamos esse canal na mensagem e buscamos nome e foto dele na API oficial (app da seção Audiência).
// canais = todos já vistos (as mensagens antigas continuam com a foto); presentes = os da collab de agora
const collab = { ativa: false, canais: {}, presentes: [], espera: new Set(), timer: null };
const collabPublica = () => ({ ativa: collab.ativa, canais: collab.canais, presentes: collab.presentes });
const avisarCollab = () => enviar({ tipo: 'collab', collab: collabPublica() });
async function buscarCanais() {
  collab.timer = null;
  const ids = [...collab.espera].slice(0, 100);
  if (!ids.length || !cfg.twitchClientId || !cfg.twitchClientSecret) return;
  try {
    const r = await fetch('https://api.twitch.tv/helix/users?' + ids.map(i => 'id=' + i).join('&'),
      { headers: { 'Client-Id': cfg.twitchClientId, Authorization: 'Bearer ' + await tokenApp('twitch') } });
    if (r.status === 401) tokensApp.twitch = null;
    if (!r.ok) throw new Error('resposta ' + r.status);
    for (const u of (await r.json()).data || []) if (collab.canais[u.id]) Object.assign(collab.canais[u.id], { login: u.login, nome: u.display_name || u.login, foto: u.profile_image_url || '' });
    ids.forEach(i => collab.espera.delete(i));
    avisarCollab();
  } catch (e) { log('collab: não li os canais:', e.message); collab.timer = setTimeout(buscarCanais, 60000); }
}
function canalDeOrigem(tags, meu) {              // id do canal de onde veio a mensagem (null = fora de collab)
  const id = /^\d+$/.test(tags['source-room-id'] || '') ? tags['source-room-id'] : null;
  let mudou = collab.ativa !== !!id;
  if (mudou) { collab.ativa = !!id; collab.presentes = []; log(id ? 'collab: começou' : 'collab: terminou'); }
  if (id && !collab.presentes.includes(id)) { collab.presentes.push(id); mudou = true; }
  if (id && !collab.canais[id]) {
    const proprio = id === tags['room-id'];
    collab.canais[id] = { login: proprio ? meu : '', nome: proprio ? meu : '', foto: '', proprio };
    collab.espera.add(id);
    if (!collab.timer) collab.timer = setTimeout(buscarCanais, 150);      // junta vários canais num pedido só
  }
  if (mudou) avisarCollab();
  return id;
}
function conectarTwitch() {
  clearTimeout(twitch.timer);
  if (twitch.ws) { twitch.ws.onclose = null; try { twitch.ws.close(); } catch {} twitch.ws = null; }
  const canal = (cfg.twitch || '').trim().toLowerCase().replace(/^.*twitch\.tv\//, '').replace(/[^a-z0-9_]/g, '');
  if (!canal) return setStatus('twitch', 'desligado');
  setStatus('twitch', 'conectando');
  const ws = new WebSocket('wss://irc-ws.chat.twitch.tv:443');
  twitch.ws = ws;
  ws.onopen = () => {
    ws.send('CAP REQ :twitch.tv/tags twitch.tv/commands');
    ws.send('PASS SCHMOOPIIE');
    ws.send(`NICK justinfan${Math.floor(10000 + Math.random() * 80000)}`);
    ws.send(`JOIN #${canal}`);
  };
  ws.onmessage = ev => {
    for (const linha of String(ev.data).split('\r\n')) {
      if (!linha) continue;
      if (linha.startsWith('PING')) { ws.send('PONG :tmi.twitch.tv'); continue; }
      let resto = linha, tags = {};
      if (resto[0] === '@') { const sp = resto.indexOf(' '); tags = tagsIRC(resto.slice(1, sp)); resto = resto.slice(sp + 1); }
      let prefixo = '';
      if (resto[0] === ':') { const sp = resto.indexOf(' '); prefixo = resto.slice(1, sp); resto = resto.slice(sp + 1); }
      const ti = resto.indexOf(' :');
      const cab = (ti >= 0 ? resto.slice(0, ti) : resto).split(' ');
      const trailing = ti >= 0 ? resto.slice(ti + 2) : '';
      const cmd = cab[0];
      if (cmd === '366' || cmd === 'ROOMSTATE') { twitch.tent = 0; setStatus('twitch', 'conectado: #' + canal); }
      const user = tags['display-name'] || prefixo.split('!')[0];
      const badges = tags['source-badges'] ?? tags.badges ?? '';          // na collab: os selos da pessoa no canal de onde ela escreveu
      const papel = { mod: /moderator/.test(badges), membro: /subscriber|founder/.test(badges), dono: /broadcaster/.test(badges), vip: /vip/.test(badges) };
      if (cmd === 'PRIVMSG') {
        let texto = trailing, acao = false;
        if (texto.startsWith('\x01ACTION ')) { texto = texto.slice(8, -1); acao = true; }
        const login = prefixo.split('!')[0].toLowerCase();
        if (jarvimp && jarvimp.ecoDoBot(login, texto)) continue;       // a resposta do Jarvimp já entrou com o ícone dele
        const origem = canalDeOrigem(tags, canal), deFora = !!origem && origem !== tags['room-id'];
        const base = { id: 'tw-' + (tags.id || Date.now()), plat: 'twitch', user, login, cor: tags.color || '', papel, partes: partesTwitch(texto, tags.emotes), acao, ...(origem && { canal: origem }) };
        // bits mandados no canal de outra pessoa não viram alerta aqui, e o Jarvimp só responde quem está no próprio canal
        if (tags.bits && !deFora) novaMsg({ ...base, tipo: 'alerta', alerta: 'bits', titulo: `${user} mandou ${tags.bits} bits`, valor: tags.bits });
        else { const m = { ...base, tipo: 'msg' }; novaMsg(m); if (jarvimp && !deFora) jarvimp.aoChat(m).catch(e => log('Jarvimp:', e.message)); }
      } else if (cmd === 'USERNOTICE') {
        const id = tags['msg-id'];
        const mapa = { sub: 'sub', resub: 'sub', subgift: 'gift', submysterygift: 'gift', raid: 'raid', anongiftpaidupgrade: 'sub', giftpaidupgrade: 'sub' };
        if (!mapa[id]) continue;
        novaMsg({ id: 'tw-' + (tags.id || Date.now()), plat: 'twitch', tipo: 'alerta', alerta: mapa[id], user: tags['msg-param-displayName'] || user, papel,
          titulo: tags['system-msg'] || id, partes: trailing ? partesTwitch(trailing, tags.emotes) : [] });
      } else if (cmd === 'CLEARMSG') {
        const alvo = 'tw-' + tags['target-msg-id']; esconder(m => m.id === alvo);
      } else if (cmd === 'CLEARCHAT' && trailing) {
        const alvo = trailing.toLowerCase(); esconder(m => m.plat === 'twitch' && m.user.toLowerCase() === alvo);
      }
    }
  };
  ws.onclose = () => {
    twitch.ws = null;
    const espera = Math.min(30000, 2000 * 2 ** twitch.tent++);
    setStatus('twitch', 'reconectando');
    twitch.timer = setTimeout(conectarTwitch, espera);
  };
  ws.onerror = () => {};
}

// ---------------------------------------------------------------- YOUTUBE (lê o chat da página da live: sem cota de API)
const yt = { gen: 0 };
const dormir = ms => new Promise(r => setTimeout(r, ms));
const runsTexto = r => (r?.simpleText ?? (r?.runs || []).map(x => x.text || '').join('')) || '';
function partesYT(runs) {
  return (runs || []).map(r => r.emoji
    ? { t: 'emote', url: r.emoji.image?.thumbnails?.at(-1)?.url, v: r.emoji.shortcuts?.[0] || '' }
    : { t: 'texto', v: r.text || '' });
}
async function acharVideoYT(entrada) {
  const e = (entrada || '').trim();
  const direto = e.match(/(?:v=|youtu\.be\/|live\/)([\w-]{11})/) || e.match(/^([\w-]{11})$/);
  if (direto) return direto[1];
  const handle = e.replace(/^.*youtube\.com\//, '').replace(/\/.*$/, '');
  const url = `https://www.youtube.com/${handle.startsWith('@') || handle.startsWith('channel/') ? handle : '@' + handle}/live`;
  const html = await (await fetch(url, { headers: { 'User-Agent': UA, 'Accept-Language': 'pt-BR', Cookie: 'SOCS=CAI; CONSENT=YES+1' } })).text();
  const can = html.match(/<link rel="canonical" href="https:\/\/www\.youtube\.com\/watch\?v=([\w-]{11})"/);
  if (!can) return null;
  if (!/"isLive":true|"isLiveNow":true/.test(html)) return null;
  return can[1];
}
function itemYT(item) {
  const r = item.liveChatTextMessageRenderer || item.liveChatPaidMessageRenderer || item.liveChatMembershipItemRenderer
    || item.liveChatPaidStickerRenderer || item.liveChatSponsorshipsGiftPurchaseAnnouncementRenderer;
  if (!r) return null;
  const badges = (r.authorBadges || []).map(b => b.liveChatAuthorBadgeRenderer || {});
  const papel = {
    mod: badges.some(b => b.icon?.iconType === 'MODERATOR'), dono: badges.some(b => b.icon?.iconType === 'OWNER'),
    membro: badges.some(b => b.customThumbnail), vip: false };
  const user = runsTexto(r.authorName).replace(/^@/, '') ||
    runsTexto(r.header?.liveChatSponsorshipsHeaderRenderer?.authorName).replace(/^@/, '');
  const base = { id: 'yt-' + r.id, plat: 'youtube', user, papel, partes: partesYT(r.message?.runs) };
  if (item.liveChatTextMessageRenderer) return { ...base, tipo: 'msg' };
  if (item.liveChatPaidMessageRenderer) {
    const v = runsTexto(r.purchaseAmountText);
    return { ...base, tipo: 'alerta', alerta: 'superchat', valor: v, titulo: `Super Chat de ${user}: ${v}` };
  }
  if (item.liveChatPaidStickerRenderer) {
    const v = runsTexto(r.purchaseAmountText);
    return { ...base, tipo: 'alerta', alerta: 'superchat', valor: v, titulo: `Super Sticker de ${user}: ${v}` };
  }
  if (item.liveChatMembershipItemRenderer) {
    return { ...base, tipo: 'alerta', alerta: 'sub', titulo: `${user} virou membro! ${runsTexto(r.headerSubtext)}`.trim() };
  }
  const h = r.header?.liveChatSponsorshipsHeaderRenderer;
  return { ...base, tipo: 'alerta', alerta: 'gift', titulo: `${user}: ${runsTexto(h?.primaryText)}`, partes: [] };
}
async function loopYoutube(gen) {
  while (gen === yt.gen) {
    try {
      if (!cfg.youtube) { setStatus('youtube', 'desligado'); return; }
      setStatus('youtube', 'procurando live');
      const vid = await acharVideoYT(cfg.youtube);
      if (gen !== yt.gen) return;
      if (!vid) { setStatus('youtube', 'sem live agora (tenta de novo em 1 min)'); await dormir(60000); continue; }
      const page = await (await fetch(`https://www.youtube.com/live_chat?is_popout=1&v=${vid}`,
        { headers: { 'User-Agent': UA, 'Accept-Language': 'pt-BR', Cookie: 'SOCS=CAI; CONSENT=YES+1' } })).text();
      const chave = page.match(/"INNERTUBE_API_KEY":"([^"]+)"/)?.[1];
      const versao = page.match(/"clientVersion":"([^"]+)"/)?.[1] || '2.20241201.00.00';
      let cont = page.match(/"continuation":"([^"]+)"/)?.[1];
      if (!chave || !cont) { setStatus('youtube', 'chat da live indisponível'); await dormir(60000); continue; }
      setStatus('youtube', 'conectado: live ' + vid);
      Object.assign(yt, { vid, chave, versao });           // usado para ler a audiência da live
      setTimeout(atualizarAudiencia, 1500);
      let falhas = 0;
      while (gen === yt.gen && cont) {
        const res = await fetch(`https://www.youtube.com/youtubei/v1/live_chat/get_live_chat?key=${chave}&prettyPrint=false`, {
          method: 'POST', headers: { 'User-Agent': UA, 'Content-Type': 'application/json' },
          body: JSON.stringify({ context: { client: { clientName: 'WEB', clientVersion: versao, hl: 'pt', gl: 'BR' } }, continuation: cont }) });
        if (!res.ok) { if (++falhas > 3) break; await dormir(3000); continue; }
        falhas = 0;
        const j = await res.json();
        const lc = j.continuationContents?.liveChatContinuation;
        if (!lc) break;
        for (const a of lc.actions || []) {
          if (a.addChatItemAction) { const m = itemYT(a.addChatItemAction.item); if (m) novaMsg(m); }
          else if (a.markChatItemAsDeletedAction) { const alvo = 'yt-' + a.markChatItemAsDeletedAction.targetItemId; esconder(m => m.id === alvo); }
        }
        const c = lc.continuations?.[0] || {};
        const d = c.invalidationContinuationData || c.timedContinuationData || c.reloadContinuationData;
        cont = d?.continuation;
        await dormir(Math.max(1500, Math.min(6000, d?.timeoutMs || 3000)));
      }
      yt.vid = null;
      setStatus('youtube', 'live terminou ou caiu, procurando de novo');
      await dormir(10000);
    } catch (e) {
      setStatus('youtube', 'erro: ' + e.message); await dormir(30000);
    }
  }
}
function conectarYoutube() { yt.gen++; yt.vid = null; loopYoutube(yt.gen); }

// ---------------------------------------------------------------- KICK (WebSocket do chat, leitura sem login)
const kick = { ws: null, tent: 0, timer: null };
const KICK_PUSHER = 'wss://ws-us2.pusher.com/app/34bf7a0ff419a2a775b9?protocol=7&client=js&version=8.4.0-rc2&flash=false';
function partesKick(txt) {
  const partes = []; let i = 0;
  for (const m of txt.matchAll(/\[emote:(\d+):([^\]]*)\]/g)) {
    if (m.index > i) partes.push({ t: 'texto', v: txt.slice(i, m.index) });
    partes.push({ t: 'emote', url: `https://files.kick.com/emotes/${m[1]}/fullsize`, v: m[2] });
    i = m.index + m[0].length;
  }
  if (i < txt.length) partes.push({ t: 'texto', v: txt.slice(i) });
  return partes;
}
async function idSalaKick(slug) {
  if (cfg.kickChatroomId) return cfg.kickChatroomId;
  // a Kick às vezes bloqueia a consulta por alguns segundos (Cloudflare): tenta 3 vezes
  for (let t = 0; t < 3; t++) {
    for (const v of ['v2', 'v1']) {
      try {
        const r = await fetch(`https://kick.com/api/${v}/channels/${slug}`, { headers: { 'User-Agent': UA, Accept: 'application/json' } });
        if (r.ok) {
          const j = await r.json();
          if (j.chatroom?.id) {
            const id = String(j.chatroom.id);
            if (cfg.kickSalaGuardada !== `${slug}:${id}`) { cfg.kickSalaGuardada = `${slug}:${id}`; salvarCfg(); }
            return id;
          }
        }
      } catch {}
    }
    await dormir(2000);
  }
  // não respondeu: usa a sala que já achou antes para este canal
  const [s, id] = String(cfg.kickSalaGuardada || '').split(':');
  return s === slug && id ? id : null;
}
async function conectarKick() {
  clearTimeout(kick.timer);
  if (kick.ws) { kick.ws.onclose = null; try { kick.ws.close(); } catch {} kick.ws = null; }
  const slug = (cfg.kick || '').trim().toLowerCase().replace(/^.*kick\.com\//, '').replace(/[^a-z0-9_-]/g, '');
  if (!slug) return setStatus('kick', 'desligado');
  setStatus('kick', 'conectando');
  const gen = kick.gen = (kick.gen || 0) + 1;            // só a tentativa mais nova continua (nada de conexão duplicada)
  const sala = await idSalaKick(slug);
  if (gen !== kick.gen) return;
  if (!sala) { setStatus('kick', 'a Kick bloqueou a consulta: preencha o ID da sala (Conexões)'); kick.timer = setTimeout(conectarKick, 60000); return; }
  const ws = new WebSocket(KICK_PUSHER);
  kick.ws = ws;
  ws.onmessage = ev => {
    let p; try { p = JSON.parse(ev.data); } catch { return; }
    const dados = typeof p.data === 'string' ? (() => { try { return JSON.parse(p.data); } catch { return {}; } })() : (p.data || {});
    if (p.event === 'pusher:connection_established') ws.send(JSON.stringify({ event: 'pusher:subscribe', data: { auth: '', channel: `chatrooms.${sala}.v2` } }));
    else if (p.event === 'pusher_internal:subscription_succeeded') { kick.tent = 0; setStatus('kick', 'conectado: ' + slug); }
    else if (p.event === 'pusher:ping') ws.send(JSON.stringify({ event: 'pusher:pong', data: {} }));
    else if (p.event === 'App\\Events\\ChatMessageEvent') {
      const s = dados.sender || {}; const b = (s.identity?.badges || []).map(x => x.type);
      novaMsg({ id: 'kk-' + dados.id, plat: 'kick', tipo: 'msg', user: s.username || '?', cor: s.identity?.color || '',
        papel: { mod: b.includes('moderator'), membro: b.includes('subscriber') || b.includes('founder'), dono: b.includes('broadcaster'), vip: b.includes('vip') },
        partes: partesKick(dados.content || '') });
    } else if (p.event === 'App\\Events\\MessageDeletedEvent') {
      const alvo = 'kk-' + dados.message?.id; esconder(m => m.id === alvo);
    } else if (p.event === 'App\\Events\\SubscriptionEvent') {
      novaMsg({ plat: 'kick', tipo: 'alerta', alerta: 'sub', user: dados.username, papel: {}, partes: [],
        titulo: `${dados.username} se inscreveu${dados.months > 1 ? ` (${dados.months} meses)` : ''}!` });
    } else if (p.event === 'App\\Events\\GiftedSubscriptionsEvent') {
      const n = (dados.gifted_usernames || []).length;
      novaMsg({ plat: 'kick', tipo: 'alerta', alerta: 'gift', user: dados.gifter_username, papel: {}, partes: [],
        titulo: `${dados.gifter_username} presenteou ${n} sub${n > 1 ? 's' : ''}!` });
    } else if (/KicksGifted/.test(p.event)) {
      const quem = dados.sender?.username || dados.username || 'Alguém';
      const qtd = dados.gift?.amount ?? dados.amount ?? '';
      novaMsg({ plat: 'kick', tipo: 'alerta', alerta: 'bits', user: quem, papel: {}, valor: qtd,
        partes: dados.gift?.message || dados.message ? [{ t: 'texto', v: dados.gift?.message || dados.message }] : [],
        titulo: `${quem} mandou ${qtd} Kicks${dados.gift?.name ? ' (' + dados.gift.name + ')' : ''}!` });
    } else if (p.event === 'App\\Events\\StreamHostEvent') {
      novaMsg({ plat: 'kick', tipo: 'alerta', alerta: 'raid', user: dados.host_username, papel: {}, partes: [],
        titulo: `${dados.host_username} chegou com ${dados.number_viewers} pessoas!` });
    }
  };
  ws.onclose = e => {
    kick.ws = null;
    if (e.code === 4001) {   // a Kick trocou a chave do chat de novo: atualizar KICK_PUSHER
      setStatus('kick', 'a Kick trocou a chave do chat: precisa atualizar o plugin');
      kick.timer = setTimeout(conectarKick, 10 * 60000); return;
    }
    setStatus('kick', 'reconectando');
    kick.timer = setTimeout(conectarKick, Math.min(30000, 2000 * 2 ** kick.tent++));
  };
  ws.onerror = () => {};
}

// ---------------------------------------------------------------- DOAÇÕES (Streamlabs, StreamElements, LivePix)
// Daqui vêm SÓ doações/gorjetas; subs, bits, raids e Super Chat já chegam direto das plataformas (sem repetir alerta).
function dinheiro(v, moeda) {
  try { return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: (moeda || 'BRL').toUpperCase() }).format(Number(v)); }
  catch { return `${v} ${moeda || ''}`.trim(); }
}
function novaDoacao(plat, id, user, valor, texto) {
  user = (user || 'Anônimo').trim();
  if (id && msgs.some(m => m.id === id)) return;          // nunca repete a mesma doação
  novaMsg({ id, plat, tipo: 'alerta', alerta: 'doacao', user, papel: {}, valor,
    titulo: `${user} doou ${valor}`, partes: texto ? [{ t: 'texto', v: String(texto) }] : [] });
}

// Streamlabs: Socket API (socket.io v2 falado "na mão" sobre WebSocket)
const sl = { ws: null, ping: null, timer: null, tent: 0 };
function conectarStreamlabs() {
  clearTimeout(sl.timer); clearInterval(sl.ping);
  if (sl.ws) { sl.ws.onclose = null; try { sl.ws.close(); } catch {} sl.ws = null; }
  if (!cfg.streamlabsToken) return setStatus('streamlabs', 'desligado');
  setStatus('streamlabs', 'conectando');
  const ws = new WebSocket(`wss://sockets.streamlabs.com/socket.io/?token=${encodeURIComponent(cfg.streamlabsToken)}&EIO=3&transport=websocket`);
  sl.ws = ws;
  ws.onmessage = ev => {
    const d = String(ev.data);
    if (d[0] === '0') { const o = JSON.parse(d.slice(1)); sl.ping = setInterval(() => ws.send('2'), o.pingInterval || 25000); }
    else if (d === '40') { sl.tent = 0; setStatus('streamlabs', 'conectado'); }
    else if (d.startsWith('44')) setStatus('streamlabs', 'token recusado: confira o Token de Socket API');
    else if (d.startsWith('42')) {
      let ev2; try { ev2 = JSON.parse(d.slice(2)); } catch { return; }
      const [nome, p] = ev2;
      if (nome !== 'event' || !p) return;
      if ((p.type === 'donation' || p.type === 'streamlabscharitydonation') && (!p.for || p.for === 'streamlabs')) {
        for (const m of [].concat(p.message || [])) {
          const valor = m.formatted_amount || m.formattedAmount || dinheiro(m.amount, m.currency);
          novaDoacao('streamlabs', 'sl-' + (m._id || m.id || p.event_id || Date.now()), m.name || m.from, valor, m.message);
        }
      }
    }
  };
  ws.onclose = () => {
    clearInterval(sl.ping); sl.ws = null;
    if (!status.streamlabs.startsWith('token recusado')) setStatus('streamlabs', 'reconectando');
    sl.timer = setTimeout(conectarStreamlabs, Math.min(60000, 3000 * 2 ** sl.tent++));
  };
  ws.onerror = () => {};
}

// StreamElements: Astro (WebSocket oficial), tópico channel.tips com o JWT do canal
const se = { ws: null, timer: null, tent: 0, volta: '' };
function conectarStreamElements() {
  clearTimeout(se.timer);
  if (se.ws) { se.ws.onclose = null; try { se.ws.close(); } catch {} se.ws = null; }
  if (!cfg.seJwt) return setStatus('streamelements', 'desligado');
  setStatus('streamelements', 'conectando');
  const ws = new WebSocket('wss://astro.streamelements.com/' + (se.volta ? '?reconnect_token=' + encodeURIComponent(se.volta) : ''));
  se.ws = ws; se.volta = '';
  ws.onmessage = ev => {
    let p; try { p = JSON.parse(ev.data); } catch { return; }
    if (p.type === 'welcome') ws.send(JSON.stringify({ type: 'subscribe', nonce: 'gorjetas-' + Date.now(),
      data: { topic: 'channel.tips', token: cfg.seJwt, token_type: 'jwt' } }));
    else if (p.type === 'response') {
      if (p.error) setStatus('streamelements', 'token recusado: confira o JWT (' + (p.data?.message || p.error) + ')');
      else { se.tent = 0; setStatus('streamelements', 'conectado'); }
    } else if (p.type === 'reconnect') se.volta = p.data?.reconnect_token || '';
    else if (p.type === 'message' && p.topic === 'channel.tips') {
      const d = p.data || {}, don = d.donation || {};
      if (d.status && d.status !== 'success') return;
      novaDoacao('streamelements', 'se-' + (d._id || p.id), don.user?.username, dinheiro(don.amount, don.currency), don.message);
    }
  };
  ws.onclose = () => {
    se.ws = null;
    if (!status.streamelements.startsWith('token recusado')) setStatus('streamelements', 'reconectando');
    se.timer = setTimeout(conectarStreamElements, se.volta ? 500 : Math.min(60000, 3000 * 2 ** se.tent++));
  };
  ws.onerror = () => {};
}

// LivePix: não tem tempo real; pergunta as mensagens novas a cada 5 s (API oficial, client credentials)
const lp = { gen: 0, token: '', expira: 0, vistos: new Set() };
async function tokenLivePix() {
  if (lp.token && Date.now() < lp.expira) return lp.token;
  const r = await fetch('https://oauth.livepix.gg/oauth2/token', { method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id: cfg.livepixId, client_secret: cfg.livepixSecret, scope: 'messages:read' }) });
  if (!r.ok) throw new Error('credenciais recusadas (' + r.status + ')');
  const j = await r.json();
  lp.token = j.access_token; lp.expira = Date.now() + ((j.expires_in || 3600) - 60) * 1000;
  return lp.token;
}
async function loopLivePix(gen) {
  let primeira = true;
  while (gen === lp.gen) {
    if (!cfg.livepixId || !cfg.livepixSecret) return setStatus('livepix', 'desligado');
    try {
      const t = await tokenLivePix();
      const r = await fetch('https://api.livepix.gg/v2/messages?limit=20', { headers: { Authorization: 'Bearer ' + t, Accept: 'application/json' } });
      if (r.status === 401) { lp.token = ''; throw new Error('acesso expirou, renovando'); }
      if (!r.ok) throw new Error('resposta ' + r.status);
      const lista = ((await r.json()).data || []).slice().sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
      for (const m of lista) {
        if (lp.vistos.has(m.id)) continue;
        lp.vistos.add(m.id);
        if (!primeira) novaDoacao('livepix', 'lp-' + m.id, m.username, dinheiro((m.amount || 0) / 100, m.currency || 'BRL'), m.message);
      }
      primeira = false;      // na primeira volta só marca o que já existia (não repete doações antigas)
      setStatus('livepix', 'conectado');
    } catch (e) { setStatus('livepix', 'erro: ' + e.message); }
    await dormir(5000);
  }
}
function conectarLivePix() { lp.gen++; lp.token = ''; loopLivePix(lp.gen); }


// ---------------------------------------------------------------- AUDIÊNCIA (pessoas assistindo agora), a cada 30 s
// Twitch e Kick: APIs oficiais com app grátis (client credentials). YouTube: a mesma página da live que o chat já lê.
const tokensApp = { twitch: null, kick: null };
async function tokenApp(qual) {
  const t = tokensApp[qual];
  if (t && Date.now() < t.expira) return t.token;
  const [url, id, segredo] = qual === 'twitch'
    ? ['https://id.twitch.tv/oauth2/token', cfg.twitchClientId, cfg.twitchClientSecret]
    : ['https://id.kick.com/oauth/token', cfg.kickClientId, cfg.kickClientSecret];
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id: id, client_secret: segredo }) });
  if (!r.ok) throw new Error('app recusado (' + r.status + ')');
  const j = await r.json();
  tokensApp[qual] = { token: j.access_token, expira: Date.now() + ((j.expires_in || 3600) - 120) * 1000 };
  return j.access_token;
}
const canalTwitch = () => (cfg.twitch || '').trim().toLowerCase().replace(/^.*twitch\.tv\//, '').replace(/[^a-z0-9_]/g, '');
const canalKick = () => (cfg.kick || '').trim().toLowerCase().replace(/^.*kick\.com\//, '').replace(/[^a-z0-9_-]/g, '');
async function audienciaTwitch() {
  if (!cfg.twitchClientId || !cfg.twitchClientSecret || !canalTwitch()) return null;
  const tk = await tokenApp('twitch');
  const r = await fetch('https://api.twitch.tv/helix/streams?user_login=' + encodeURIComponent(canalTwitch()),
    { headers: { 'Client-Id': cfg.twitchClientId, Authorization: 'Bearer ' + tk } });
  if (r.status === 401) { tokensApp.twitch = null; throw new Error('acesso expirou'); }
  if (!r.ok) throw new Error('resposta ' + r.status);
  const d = (await r.json()).data?.[0];
  return d ? d.viewer_count : 'off';
}
async function audienciaKick() {
  if (!cfg.kickClientId || !cfg.kickClientSecret || !canalKick()) return null;
  const tk = await tokenApp('kick');
  const r = await fetch('https://api.kick.com/public/v1/channels?slug=' + encodeURIComponent(canalKick()),
    { headers: { Authorization: 'Bearer ' + tk, Accept: 'application/json' } });
  if (r.status === 401) { tokensApp.kick = null; throw new Error('acesso expirou'); }
  if (!r.ok) throw new Error('resposta ' + r.status);
  const st = (await r.json()).data?.[0]?.stream;
  return st?.is_live ? (st.viewer_count ?? 0) : 'off';
}
async function audienciaYoutube() {
  if (!yt.vid || !yt.chave) return cfg.youtube ? 'off' : null;
  const r = await fetch(`https://www.youtube.com/youtubei/v1/updated_metadata?key=${yt.chave}&prettyPrint=false`, {
    method: 'POST', headers: { 'User-Agent': UA, 'Content-Type': 'application/json' },
    body: JSON.stringify({ context: { client: { clientName: 'WEB', clientVersion: yt.versao, hl: 'pt', gl: 'BR' } }, videoId: yt.vid }) });
  if (!r.ok) throw new Error('resposta ' + r.status);
  const j = await r.json();
  for (const a of j.actions || []) {
    const vc = a.updateViewershipAction?.viewCount?.videoViewCountRenderer;
    if (vc) {
      if (vc.originalViewCount != null) return Number(vc.originalViewCount);
      const n = runsTexto(vc.viewCount).replace(/\D/g, '');
      if (n) return Number(n);
    }
  }
  return null;
}
let audienciaRodando = false;
async function atualizarAudiencia() {
  if (audienciaRodando || process.argv.includes('--demo')) return;
  audienciaRodando = true;
  const antes = JSON.stringify(audiencia);
  for (const [plat, fn] of [['twitch', audienciaTwitch], ['youtube', audienciaYoutube], ['kick', audienciaKick], ['x', () => x.audiencia()]]) {
    try { audiencia[plat] = await fn(); }
    catch (e) { audiencia[plat] = null; log(`audiência ${plat}: ${e.message}`); }
  }
  audienciaRodando = false;
  if (JSON.stringify(audiencia) !== antes) enviar({ tipo: 'audiencia', audiencia });
}


// ---------------------------------------------------------------- ATUALIZAÇÃO (Releases do GitHub)
// Ao ligar e a cada 6 h, compara a versão instalada com a última Release. "Atualizar agora" baixa o instalador
// oficial da Release, confere o SHA-256 que o GitHub publica e abre o instalador (o Windows pede permissão;
// o instalador fecha o OBS, atualiza e abre de novo).
const REPO = 'manoimp/plugin-multichat-manoimp-stream';
const VERSAO = (() => { try { return fs.readFileSync(path.join(DIR, 'versao.txt'), 'utf8').trim(); } catch { return 'dev'; } })();
let atualizacao = { atual: VERSAO, nova: null, notas: '', pagina: `https://github.com/${REPO}/releases`, verificado: null, estado: 'ok', erro: '' };
const numVersao = v => String(v || '').replace(/^v/i, '').split(/[.-]/).slice(0, 3).map(n => parseInt(n, 10) || 0);
function maisNova(a, b) { const x = numVersao(a), y = numVersao(b); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; }
let releaseInfo = null;
async function verificarAtualizacao() {
  try {
    const r = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { 'User-Agent': 'mano-imp-multichat', Accept: 'application/vnd.github+json' } });
    if (r.status === 404) { atualizacao = { ...atualizacao, nova: null, verificado: Date.now(), estado: 'ok', erro: '' }; }
    else if (!r.ok) throw new Error('GitHub respondeu ' + r.status);
    else {
      const j = await r.json();
      const asset = (j.assets || []).find(a => /instalador.*\.exe$/i.test(a.name)) || (j.assets || []).find(a => /\.exe$/i.test(a.name));
      releaseInfo = asset ? { url: asset.browser_download_url, nome: asset.name, digest: asset.digest || '', tamanho: asset.size } : null;
      const tem = VERSAO !== 'dev' && maisNova(j.tag_name, VERSAO) && !!asset;
      // se o instalador já foi aberto, continua "instalando" (não reativa o botão nem baixa de novo)
      const estado = atualizacao.estado === 'instalando' && instaladorAberto() ? 'instalando' : 'ok';
      atualizacao = { ...atualizacao, nova: tem ? String(j.tag_name).replace(/^v/i, '') : null, notas: tem ? String(j.body || '').slice(0, 1200) : '',
        pagina: j.html_url || atualizacao.pagina, verificado: Date.now(), estado, erro: '' };
    }
  } catch (e) { atualizacao = { ...atualizacao, verificado: Date.now(), erro: e.message }; }
  enviar({ tipo: 'atualizacao', atualizacao });
  if (atualizacao.nova) log(`atualização disponível: ${VERSAO} -> ${atualizacao.nova}`);
}
// o instalador (Inno Setup) já está rodando? (nome do .exe da Release, ou o .tmp que ele cria)
function instaladorAberto() {
  try {
    const lista = require('child_process').execSync('tasklist /FO CSV /NH', { windowsHide: true, encoding: 'utf8' });
    return /"(Impstudio-MULTICHAT|Mano-Imp-Multichat)-[\d.]+-Instalador(\.tmp)?/i.test(lista);
  } catch { return false; }
}
async function baixarEInstalar() {
  if (!atualizacao.nova || !releaseInfo) throw new Error('nenhuma atualização para instalar');
  if (instaladorAberto()) {
    atualizacao = { ...atualizacao, estado: 'instalando', erro: '' }; enviar({ tipo: 'atualizacao', atualizacao });
    return;
  }
  const u = new URL(releaseInfo.url);
  if (u.hostname !== 'github.com' || !u.pathname.startsWith(`/${REPO}/releases/download/`)) throw new Error('endereço do instalador inesperado');
  const sha = buf => 'sha256:' + require('crypto').createHash('sha256').update(buf).digest('hex');
  const pasta = path.join(require('os').tmpdir(), 'mano-imp-multichat-atualizacao');
  fs.mkdirSync(pasta, { recursive: true });
  let arq = path.join(pasta, releaseInfo.nome.replace(/[^\w.\-]/g, '_'));
  // já baixado antes e íntegro? reaproveita (não baixa de novo)
  let pronto = false;
  try { pronto = !!releaseInfo.digest && sha(fs.readFileSync(arq)) === releaseInfo.digest.toLowerCase(); } catch {}
  if (!pronto) {
    atualizacao = { ...atualizacao, estado: 'baixando', erro: '' }; enviar({ tipo: 'atualizacao', atualizacao });
    const r = await fetch(releaseInfo.url, { headers: { 'User-Agent': 'mano-imp-multichat' } });
    if (!r.ok) throw new Error('download falhou (' + r.status + ')');
    const dados = Buffer.from(await r.arrayBuffer());
    if (releaseInfo.digest && releaseInfo.digest.toLowerCase() !== sha(dados)) throw new Error('o arquivo baixado não confere com o do GitHub (SHA-256)');
    try { fs.writeFileSync(arq, dados); }
    catch (e) {
      if (e.code !== 'EBUSY' && e.code !== 'EPERM') throw e;
      arq = arq.replace(/\.exe$/i, `-${Date.now()}.exe`);       // o arquivo antigo está preso: salva com outro nome
      fs.writeFileSync(arq, dados);
    }
  }
  // abre pelo Explorer: o instalador roda fora do OBS (não é derrubado quando o OBS fecha) e o Windows pede a permissão
  require('child_process').spawn('explorer.exe', [arq], { detached: true, stdio: 'ignore', windowsHide: false }).unref();
  atualizacao = { ...atualizacao, estado: 'instalando' }; enviar({ tipo: 'atualizacao', atualizacao });
  log('instalador da versão ' + atualizacao.nova + ' aberto: ' + arq);
}

// ---------------------------------------------------------------- simulação (prévia com exemplos)
const EXEMPLOS = [
  ['twitch', 'msg', 'LucasPlays', 'Salve Imp! Bora pegar esse chefe hoje', { membro: true }],
  ['youtube', 'msg', 'Mariana Costa', 'Primeira vez na live, que overlay bonito 😍', {}],
  ['kick', 'msg', 'zeca_br', 'KICK NA ÁREA!! tamo junto', {}],
  ['twitch', 'msg', 'ModDoImp', 'Lembrando: sem spoiler no chat, galera', { mod: true }],
  ['youtube', 'msg', 'Rafa Gamer', 'Imp, qual a melhor classe pra começar?', { membro: true }],
  ['kick', 'msg', 'thaisx', 'essa música é muito boa kkkk', {}],
  ['twitch', 'alerta', 'NightOwl', 'NightOwl se inscreveu por 6 meses!', { membro: true }, 'sub'],
  ['youtube', 'alerta', 'Pedro Alves', 'Super Chat de Pedro Alves: R$ 20,00', {}, 'superchat', 'Valeu pelas dicas de ontem, Imp!'],
  ['kick', 'alerta', 'brunin', 'brunin presenteou 5 subs!', {}, 'gift'],
  ['twitch', 'alerta', 'CanalAmigo', 'CanalAmigo chegou com 87 pessoas!', {}, 'raid'],
  ['livepix', 'doacao', 'Juliana', 'R$ 15,00', {}, '', 'Pix pro café do Imp ☕'],
  ['streamlabs', 'doacao', 'GuiFPS', 'R$ 50,00', {}, '', 'Faz a build de novo amanhã!'],
  ['x', 'msg', 'Caio Lima', 'Vim pelo X, bora pra live!', {}],
  ['streamelements', 'doacao', 'darkmage', 'R$ 10,00', {}, '', ''],
  ['twitch', 'msg', 'NightOwl', '@mano_imp bora uma partida depois da live?', { membro: true }],
  ['youtube', 'msg', 'Bia Santos', '@manoimp ficou brabo demais esse overlay!', {}],
];
let ex = 0;
function simular() {
  if (EXEMPLOS[ex % EXEMPLOS.length][0] === 'x' && !x.LIGADO) ex++;       // X em produção: sem exemplo dele
  const [plat, tipo, user, a, papel, alerta, extra] = EXEMPLOS[ex++ % EXEMPLOS.length];
  if (tipo === 'doacao') return novaDoacao(plat, '', user, a, extra);
  if (tipo === 'msg') novaMsg({ plat, tipo, user, papel, partes: [{ t: 'texto', v: a }] });
  else novaMsg({ plat, tipo, alerta, user, papel, titulo: a, partes: extra ? [{ t: 'texto', v: extra }] : [] });
}

// ---------------------------------------------------------------- HTTP
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf', '.txt': 'text/plain; charset=utf-8' };
function corpo(req) {
  return new Promise(r => { let b = ''; req.on('data', c => b += c); req.on('end', () => { try { r(JSON.parse(b || '{}')); } catch { r({}); } }); });
}
const json = (res, o) => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)); };

// ---------------------------------------------------------------- JARVIMP (bot do chat) — ver jarvimp.js
let jarvimp = null;
jarvimp = require('./jarvimp')({ cfg, salvarCfg, enviar, novaMsg, log, porta: cfg.porta });
const x = require('./x')({ cfg, salvarCfg, enviar, novaMsg, esconder, setStatus, log, porta: cfg.porta });
// quantas fontes do OBS estão com a tela do Jarvimp aberta (a doca mostra; ajuda a saber por que ele não aparece)
const telasJarvimp = () => [...clientes].filter(c => c.tela === '/jarvimp').length;
const avisarTelas = () => enviar({ tipo: 'telas', jarvimp: telasJarvimp() });

const estadoInicial = () => ({ tipo: 'estado', msgs: msgs.filter(m => !m.oculta).slice(-80), fixada, status, audiencia, atualizacao, collab: collabPublica(),
  jarvimp: jarvimp.publico(), telasJarvimp: telasJarvimp(), x: x.publico(), cfg: cfgPublica() });
// só as telas do próprio plugin falam com o servidor: um site aberto no navegador não lê o chat nem muda as configurações
const LOCAIS = new Set([`127.0.0.1:${cfg.porta}`, `localhost:${cfg.porta}`]);
const pedidoLocal = req => LOCAIS.has(req.headers.host) && (!req.headers.origin || LOCAIS.has(req.headers.origin.replace(/^http:\/\//, '')));

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const p = url.pathname;
  if (!pedidoLocal(req)) { res.writeHead(403); return res.end(); }
  if (p === '/eventos') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
    const c = { manda: txt => res.write(`data: ${txt}\n\n`) };
    c.manda(JSON.stringify(estadoInicial()));
    clientes.add(c);
    const ka = setInterval(() => res.write(': ka\n\n'), 15000);
    req.on('close', () => { clientes.delete(c); clearInterval(ka); });
    return;
  }
  if (req.method === 'POST' && p.startsWith('/api/')) {
    const b = await corpo(req);
    const acao = p.slice(5);
    if (acao === 'fixar') { fixada = msgs.find(m => m.id === b.id) || null; enviar({ tipo: 'fixar', msg: fixada }); }
    else if (acao === 'desafixar') { fixada = null; enviar({ tipo: 'fixar', msg: null }); }
    else if (acao === 'esconder') esconder(m => m.id === b.id);
    else if (acao === 'simular') simular();
    else if (acao === 'jarvimp-login') {
      if (!cfg.twitchClientId || !cfg.twitchClientSecret) return json(res, { ok: false, erro: 'Preencha antes o app da Twitch (Client ID e Secret) na seção Audiência.' });
      // abre o navegador padrão na página oficial de login da Twitch (passando pelo servidor para gerar a proteção do login)
      require('child_process').spawn('explorer.exe', [`http://localhost:${cfg.porta}/auth/twitch/iniciar`], { detached: true, stdio: 'ignore' }).unref();
    }
    else if (acao === 'jarvimp-sair') jarvimp.desconectar();
    else if (acao === 'x-login') {
      if (!x.LIGADO) return json(res, { ok: false, erro: 'A integração com o X está em produção.' });
      if (!cfg.xClientId) return json(res, { ok: false, erro: 'Preencha antes o Client ID do app do X e salve.' });
      require('child_process').spawn('explorer.exe', [`http://127.0.0.1:${cfg.porta}/auth/x/iniciar`], { detached: true, stdio: 'ignore' }).unref();
    }
    else if (acao === 'x-sair') x.desconectar();
    else if (acao === 'abrir-link') {
      // abre no navegador padrão SÓ os endereços do "Vale um Café?" e do projeto (lista fixa)
      const PERMITIDOS = ['https://streamlabs.com/mano_imp1/tip', 'https://www.youtube.com/@manoimp/join', 'https://www.youtube.com/@manoimp?sub_confirmation=1',
        'https://console.x.com', 'https://www.twitch.tv/mano_imp', 'https://github.com/manoimp/plugin-multichat-manoimp-stream', 'https://console.anthropic.com/settings/keys', 'https://dev.twitch.tv/console'];
      if (!PERMITIDOS.includes(b.url)) return json(res, { ok: false });
      require('child_process').spawn('explorer.exe', [b.url], { detached: true, stdio: 'ignore' }).unref();
    }
    else if (acao === 'jarvimp-comandos') await jarvimp.lerComandosSE();
    else if (acao === 'jarvimp-testar') {
      const resposta = await jarvimp.responder({ user: 'Teste', login: 'teste-doca', texto: String(b.texto || '').slice(0, 300), teste: true });
      return json(res, { ok: true, resposta });
    }
    else if (acao === 'verificar-atualizacao') { await verificarAtualizacao(); return json(res, { ok: true, atualizacao }); }
    else if (acao === 'atualizar') {
      try { await baixarEInstalar(); }
      catch (e) { atualizacao = { ...atualizacao, estado: 'ok', erro: e.message }; enviar({ tipo: 'atualizacao', atualizacao }); return json(res, { ok: false, erro: e.message }); }
    }
    else if (acao === 'config') {
      const antes = { ...cfg };
      if (b.visual === null) cfg.visual = { ...VISUAL_PADRAO };                 // restaurar padrão
      else if (b.visual) cfg.visual = limparVisual({ ...cfg.visual, ...b.visual });
      for (const k of Object.keys(PADRAO)) {
        if (!(k in b) || k === 'porta' || SO_SERVIDOR.includes(k)) continue;
        if (SEGREDOS.includes(k)) {            // segredo: vazio = mantém o salvo; null = apaga
          if (b[k] === null) cfg[k] = ''; else if (typeof b[k] === 'string' && b[k].trim()) cfg[k] = b[k].trim();
        } else cfg[k] = b[k];
      }
      salvarCfg();
      if (antes.twitch !== cfg.twitch) { Object.assign(collab, { ativa: false, presentes: [] }); avisarCollab(); conectarTwitch(); }
      if (antes.youtube !== cfg.youtube) conectarYoutube();
      if (antes.kick !== cfg.kick || antes.kickChatroomId !== cfg.kickChatroomId) conectarKick();
      if (antes.streamlabsToken !== cfg.streamlabsToken) conectarStreamlabs();
      if (antes.seJwt !== cfg.seJwt) conectarStreamElements();
      if (antes.livepixId !== cfg.livepixId || antes.livepixSecret !== cfg.livepixSecret) conectarLivePix();
      if (antes.seJwt !== cfg.seJwt) jarvimp.lerComandosSE();
      jarvimp.avisarDoca();
      if (['xClientId', 'xClientSecret', 'xBearer'].some(k => antes[k] !== cfg[k])) { x.mudouConfig(); atualizarAudiencia(); }
      if (['twitchClientId', 'twitchClientSecret', 'kickClientId', 'kickClientSecret', 'twitch', 'kick'].some(k => antes[k] !== cfg[k])) {
        tokensApp.twitch = null; tokensApp.kick = null; atualizarAudiencia(); buscarCanais();
      }
      enviar({ tipo: 'config', cfg: cfgPublica() });
    } else { res.writeHead(404); return res.end(); }
    return json(res, { ok: true });
  }
  if (p === '/auth/twitch/iniciar') {
    if (!cfg.twitchClientId) { res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Preencha o app da Twitch na doca (seção Audiência).'); }
    res.writeHead(302, { Location: jarvimp.urlLogin() }); return res.end();
  }
  if (p === '/auth/x/iniciar') {
    if (!x.LIGADO) { res.writeHead(404); return res.end(); }
    if (!cfg.xClientId) { res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Preencha o app do X na doca (aba Conexões).'); }
    res.writeHead(302, { Location: x.urlLogin() }); return res.end();
  }
  if (p === '/auth/twitch' || p === '/auth/x') {
    const doX = p === '/auth/x';
    const pagina = (titulo, texto) => `<!DOCTYPE html><meta charset="utf-8"><title>${titulo}</title><body style="font:16px Poppins,Segoe UI,sans-serif;background:#121112;color:#f2f2f2;display:grid;place-items:center;height:100vh;margin:0"><div style="max-width:520px;text-align:center"><h1 style="color:#FF0037;font-family:'League Gothic',Impact,sans-serif;font-weight:400;font-size:44px;margin:0 0 10px">${titulo}</h1><p>${texto}</p><p style="color:#8d898d;font-size:12px">Impstudio × MULTICHAT · Desenvolvido pelo Impstudio através de codificação de IA</p></div>`;
    const esc = t => String(t).replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
    if (url.searchParams.get('error')) { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); return res.end(pagina('Login cancelado', 'Nada foi conectado. Pode fechar esta aba.')); }
    try {
      const nome = await (doX ? x : jarvimp).concluirLogin(url.searchParams.get('code'), url.searchParams.get('state'));
      if (doX) atualizarAudiencia();
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end(doX ? pagina('X conectado!', `Conta <b>${esc(nome)}</b>. A audiência e o chat entram quando a live começar. Pode fechar esta aba e voltar para o OBS.`)
        : pagina('Jarvimp conectado!', `Ele vai responder no chat como <b>${esc(nome)}</b>. Pode fechar esta aba e voltar para o OBS.`));
    } catch (e) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end(pagina('Não deu certo', esc(e.message) + '<br><br>Confira se o endereço de retorno do app ' + (doX ? 'do X' : 'da Twitch') + ' é exatamente <b>' + esc((doX ? x : jarvimp).REDIRECT) + '</b>.'));
    }
  }
  const rotas = { '/': '/doca.html', '/doca': '/doca.html', '/overlay': '/overlay.html', '/contador': '/contador.html', '/jarvimp': '/jarvimp.html' };
  const arq = path.join(DIR, 'public', path.normalize(rotas[p] || p).replace(/^([\\/]\.\.)+/, ''));
  if (!arq.startsWith(path.join(DIR, 'public'))) { res.writeHead(403); return res.end(); }
  fs.readFile(arq, (err, data) => {
    if (err) { res.writeHead(404); return res.end('não encontrado'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(arq)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
});

// Tempo real por WebSocket (/ws). O navegador só abre 6 conexões HTTP por endereço e cada tela prendia uma (EventSource):
// com doca + 4 chats + Jarvimp, a tela seguinte nem carregava, as fontes não baixavam e os botões da doca travavam.
// WebSocket não entra nesse limite. Só mandamos texto; do navegador só interessam ping e fechamento.
function quadroWS(op, dados) {
  const n = dados.length;
  const cab = n < 126 ? Buffer.from([0x80 | op, n]) : n < 65536 ? Buffer.from([0x80 | op, 126, n >> 8, n & 255]) : Buffer.alloc(10);
  if (n >= 65536) { cab[0] = 0x80 | op; cab[1] = 127; cab.writeBigUInt64BE(BigInt(n), 2); }
  return Buffer.concat([cab, dados]);
}
server.on('upgrade', (req, sock) => {
  const chave = req.headers['sec-websocket-key'];
  const alvo = new URL(req.url, 'http://x');
  if (alvo.pathname !== '/ws' || !chave || !pedidoLocal(req)) { sock.end('HTTP/1.1 403 Forbidden\r\n\r\n'); return; }
  const aceite = require('crypto').createHash('sha1').update(chave + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  sock.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${aceite}\r\n\r\n`);
  sock.setNoDelay(true);
  const c = { tela: alvo.searchParams.get('tela') || '', manda: txt => sock.write(quadroWS(1, Buffer.from(txt))) };
  const ping = setInterval(() => sock.write(quadroWS(9, Buffer.alloc(0))), 20000);
  const fim = () => { clearInterval(ping); if (clientes.delete(c) && c.tela === '/jarvimp') avisarTelas(); sock.destroy(); };
  sock.on('close', fim); sock.on('error', fim); sock.on('end', fim);
  sock.on('data', b => { if ((b[0] & 15) === 8) fim(); });
  clientes.add(c);
  c.manda(JSON.stringify(estadoInicial()));
  if (c.tela === '/jarvimp') avisarTelas();
});
server.on('error', e => {
  // porta ocupada = outro multichat já está rodando (ex.: o .bat aberto); este sai quieto e a doca usa o que já existe
  log(e.code === 'EADDRINUSE' ? `porta ${cfg.porta} já em uso: outro Multichat já está rodando` : 'erro: ' + e.message);
  process.exit(0);
});
server.listen(cfg.porta, '127.0.0.1', () => {
  log(`Impstudio × MULTICHAT ${VERSAO} rodando`);
  log(`  Doca (controle):  http://127.0.0.1:${cfg.porta}/doca`);
  log(`  Overlay (live):   http://127.0.0.1:${cfg.porta}/overlay`);
  if (process.argv.includes('--demo')) {
    // modo demonstração (prints e testes do visual): não conecta em nada, só mensagens de exemplo
    Object.assign(audiencia, { twitch: 412, youtube: 1287, kick: 156, ...(x.LIGADO && { x: 93 }) });
    Object.assign(status, { twitch: 'conectado: #manoimp', youtube: 'conectado: live', kick: 'conectado: mano_imp',
      streamlabs: 'conectado', streamelements: 'conectado', livepix: 'conectado', ...(x.LIGADO && { x: 'conectado' }) });
    // canais de exemplo só na memória (nada é salvo), para as menções de exemplo acenderem
    Object.assign(cfg, { twitch: cfg.twitch || 'manoimp', youtube: cfg.youtube || '@manoimp', kick: cfg.kick || 'mano_imp' });
    for (let i = 0; i < EXEMPLOS.length; i++) simular();
    fixada = msgs.find(m => m.user === 'Rafa Gamer') || null;
    atualizacao = { ...atualizacao, atual: '1.1.0', nova: '1.2.0', notas: 'Exemplo de notas da versão (modo demonstração).', verificado: Date.now() };
    log('modo demonstração: só mensagens de exemplo');
    return;
  }
  conectarTwitch(); conectarYoutube(); conectarKick();
  conectarStreamlabs(); conectarStreamElements(); conectarLivePix();
  atualizarAudiencia(); setInterval(atualizarAudiencia, 30000);
  setTimeout(verificarAtualizacao, 4000); setInterval(verificarAtualizacao, 6 * 3600 * 1000);
});
