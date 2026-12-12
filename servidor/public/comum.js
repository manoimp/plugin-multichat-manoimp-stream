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
const NOME_PLAT = { twitch: 'Twitch', youtube: 'YouTube', kick: 'Kick', streamlabs: 'Streamlabs', streamelements: 'StreamElements', livepix: 'LivePix' };
const ROTULO_ALERTA = { sub: 'NOVO MEMBRO', gift: 'PRESENTE', raid: 'RAID', bits: 'BITS', superchat: 'SUPER CHAT', follow: 'SEGUIU', doacao: 'DOAÇÃO' };

function esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function htmlPartes(partes) {
  return (partes || []).map(p => p.t === 'emote' && p.url
    ? `<img class="emote" src="${esc(p.url)}" alt="${esc(p.v)}">`
    : esc(p.v)).join('');
}
function conectar(aoEvento) {
  let es;
  const abrir = () => {
    es = new EventSource('/eventos');
    es.onmessage = e => aoEvento(JSON.parse(e.data));
    es.onerror = () => { es.close(); setTimeout(abrir, 2000); };
  };
  abrir();
}
const api = (acao, dados = {}) => fetch('/api/' + acao, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dados) });
