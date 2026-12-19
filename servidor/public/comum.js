// Partes comuns da doca e do overlay: ícones das plataformas, texto da mensagem e conexão em tempo real.
const ICONE = {
  twitch: '<svg viewBox="0 0 24 24"><path fill="#9146FF" d="M4.3 2 3 5.4V20h5v2.6h2.8L13.4 20h4L22 15.4V2H4.3Zm15.9 12.5-2.9 2.9h-4.6l-2.5 2.5v-2.5H6.3V3.8h13.9v10.7Z"/><path fill="#9146FF" d="M16.7 7.2h-1.8v5.1h1.8V7.2Zm-4.8 0h-1.8v5.1h1.8V7.2Z"/></svg>',
  youtube: '<svg viewBox="0 0 24 24"><path fill="#FF0033" d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8Z"/><path fill="#fff" d="m9.7 15.1 5.9-3.1-5.9-3.1v6.2Z"/></svg>',
  kick: '<svg viewBox="0 0 24 24"><rect width="24" height="24" rx="4" fill="#53FC18"/><path fill="#050403" d="M5.5 4.5h4.2v4.2h1.4V7.3h1.4V5.9h1.4V4.5h4.2v4.2h-1.4v1.4h-1.4v1.4h-1.4v1h1.4v1.4h1.4v1.4h1.4v4.2h-4.2v-1.4h-1.4v-1.4h-1.4v-1.4H9.7v4.2H5.5V4.5Z"/></svg>',
  // sites de doação: selo simples com as iniciais (não é a logo oficial)
  streamlabs: '<svg viewBox="0 0 24 24"><rect width="24" height="24" rx="5" fill="#80F5D2"/><text x="12" y="16.2" text-anchor="middle" font-family="Poppins,Arial" font-weight="800" font-size="10.5" fill="#09161D">SL</text></svg>',
  streamelements: '<svg viewBox="0 0 24 24"><rect width="24" height="24" rx="5" fill="#1C2A5A"/><text x="12" y="16.2" text-anchor="middle" font-family="Poppins,Arial" font-weight="800" font-size="10.5" fill="#FFFFFF">SE</text></svg>',
  livepix: '<svg viewBox="0 0 24 24"><rect width="24" height="24" rx="5" fill="#050403"/><path fill="#32BCAD" d="m12 4.2 3.3 3.3-2 2-1.3-1.3-1.3 1.3-2-2L12 4.2Zm-4.5 4.5 2 2L8.2 12l1.3 1.3-2 2L4.2 12l3.3-3.3Zm9 0 3.3 3.3-3.3 3.3-2-2 1.3-1.3-1.3-1.3 2-2ZM12 13.3l1.3 1.3 2 2L12 19.8l-3.3-3.2 2-2 1.3-1.3Z"/></svg>',
};
ICONE.x = '<svg viewBox="0 0 24 24"><rect width="24" height="24" rx="5" fill="#050403"/><path fill="#fff" d="M16.6 5h2.3l-5 5.8L19.8 19h-4.6l-3.6-4.8L7.4 19H5.1l5.4-6.2L4.6 5h4.7l3.3 4.4zm-.8 12.6h1.3L8.6 6.3H7.2z"/></svg>';
ICONE.jarvimp = '<img class="ico-jarvimp" src="/jarvimp/icone.png" alt="Jarvimp">';   // ícone exclusivo do bot do chat
const COM_AUDIENCIA = ['twitch', 'youtube', 'kick', 'x'];
const NOME_PLAT = { x: 'X', jarvimp: 'Jarvimp', twitch: 'Twitch', youtube: 'YouTube', kick: 'Kick', streamlabs: 'Streamlabs', streamelements: 'StreamElements', livepix: 'LivePix' };
const ROTULO_ALERTA = { sub: 'NOVO MEMBRO', gift: 'PRESENTE', raid: 'RAID', bits: 'BITS', superchat: 'SUPER CHAT', follow: 'SEGUIU', doacao: 'DOAÇÃO' };

function esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function htmlPartes(partes) {
  return (partes || []).map(p => p.t === 'emote' && p.url
    ? `<img class="emote" src="${esc(p.url)}" alt="${esc(p.v)}">`
    : esc(p.v)).join('');
}
// Collab da Twitch: foto do canal de onde veio a mensagem, antes do nome (a foto pode chegar depois da mensagem)
let COLLAB = { ativa: false, canais: {} };
function miolosCanal(id) {
  const c = COLLAB.canais[id] || {};
  return c.foto ? `<img src="${esc(c.foto)}" alt="${esc(c.nome)}">` : esc((c.nome || '?')[0].toUpperCase());
}
const icoCanal = m => m.canal ? `<span class="canal" data-canal="${esc(m.canal)}" title="${esc(COLLAB.canais[m.canal]?.nome || '')}">${miolosCanal(m.canal)}</span>` : '';
function aplicarCollab(c) {
  COLLAB = { ativa: !!c?.ativa, canais: { ...COLLAB.canais, ...(c?.canais || {}) } };     // guarda os antigos: as mensagens deles ainda estão na tela
  document.querySelectorAll('.canal[data-canal]').forEach(e => { e.innerHTML = miolosCanal(e.dataset.canal); e.title = COLLAB.canais[e.dataset.canal]?.nome || ''; });
}
// Tempo real por WebSocket: não gasta as 6 conexões HTTP que o navegador permite por endereço (ver server.js)
function conectar(aoEvento) {
  const abrir = () => {
    const ws = new WebSocket(`ws://${location.host}/ws?tela=${encodeURIComponent(location.pathname)}`);
    ws.onmessage = e => aoEvento(JSON.parse(e.data));
    ws.onclose = () => setTimeout(abrir, 1500);
  };
  abrir();
  // fontes já prontas antes da primeira mensagem (sem trocar de letra na frente do público)
  for (const f of ['400 20px "League Gothic"', '500 20px Poppins', '600 20px Poppins', '700 20px Poppins', '800 20px Poppins']) document.fonts.load(f).catch(() => {});
}
const api = (acao, dados = {}) => fetch('/api/' + acao, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dados) });

// ---------------------------------------------------------------- aparência (aba Aparência da doca)
// Aplica as cores/fontes/tamanhos escolhidos como variáveis CSS; o overlay e a doca usam essas variáveis.
let VISUAL = {};
function aplicarVisual(v) {
  if (!v) return;
  VISUAL = v;
  const r = document.documentElement.style;
  const mapa = { '--principal': v.principal, '--texto-principal': v.textoPrincipal, '--balao': v.balao, '--texto-balao': v.textoBalao,
    '--etiqueta': v.etiqueta, '--texto-etiqueta': v.textoEtiqueta, '--neon': v.neon,
    '--fonte-titulo': `"${v.fonteTitulo}", "League Gothic", sans-serif`, '--fonte-texto': `"${v.fonteTexto}", "Poppins", sans-serif`,
    '--nick': v.nickFundo, '--texto-nick': v.nickTexto,
    '--esc-contador': (v.tamanhoContador || 100) / 100, '--esc-jarvimp': (v.tamanhoJarvimp || 100) / 100,
    '--esc-chat': (v.tamanhoChat || 100) / 100, '--esc-fixada': (v.tamanhoFixada || 100) / 100,
    '--raio': (v.cantos || 0) + 'px', '--caixa': v.maiusculas === false ? 'none' : 'uppercase' };
  for (const [k, val] of Object.entries(mapa)) r.setProperty(k, val);
  document.body.classList.toggle('chat-esquerda', v.chatLado === 'esquerda');
  document.body.classList.toggle('fixada-cima', v.fixadaPosicao === 'cima');
}

// paletas prontas: um clique troca todas as cores de uma vez
const PALETAS = {
  'Mano Imp':  { principal: '#FF0037', textoPrincipal: '#050403', balao: '#F2F2F2', textoBalao: '#050403', etiqueta: '#050403', textoEtiqueta: '#F2F2F2', neon: '#FF0037' },
  'Roxo':      { principal: '#9146FF', textoPrincipal: '#FFFFFF', balao: '#F4F0FF', textoBalao: '#1A1030', etiqueta: '#1A1030', textoEtiqueta: '#FFFFFF', neon: '#B98CFF' },
  'Verde':     { principal: '#53FC18', textoPrincipal: '#050403', balao: '#F1FFE9', textoBalao: '#0B1A05', etiqueta: '#0B1A05', textoEtiqueta: '#E9FFE0', neon: '#53FC18' },
  'Azul':      { principal: '#1E88FF', textoPrincipal: '#FFFFFF', balao: '#EEF5FF', textoBalao: '#061A33', etiqueta: '#061A33', textoEtiqueta: '#FFFFFF', neon: '#3FA0FF' },
  'Rosa':      { principal: '#FF3EA5', textoPrincipal: '#1A0010', balao: '#FFF0F8', textoBalao: '#1A0010', etiqueta: '#1A0010', textoEtiqueta: '#FFE3F2', neon: '#FF5CB8' },
  'Ouro':      { principal: '#FFC21A', textoPrincipal: '#1A1200', balao: '#FFF9E6', textoBalao: '#1A1200', etiqueta: '#1A1200', textoEtiqueta: '#FFE9A8', neon: '#FFD24D' },
  'Noturno':   { principal: '#FF0037', textoPrincipal: '#FFFFFF', balao: '#16141A', textoBalao: '#F2F2F2', etiqueta: '#FF0037', textoEtiqueta: '#FFFFFF', neon: '#FF2D5E' },
  'Gelo':      { principal: '#0F0F12', textoPrincipal: '#FFFFFF', balao: '#FFFFFF', textoBalao: '#0F0F12', etiqueta: '#0F0F12', textoEtiqueta: '#FFFFFF', neon: '#7FD4FF' },
};
const FONTES = ['League Gothic', 'Poppins', 'Arial', 'Segoe UI', 'Impact', 'Bahnschrift', 'Verdana', 'Trebuchet MS', 'Georgia', 'Consolas', 'Comic Sans MS'];
