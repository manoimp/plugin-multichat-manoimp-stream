// Guia · o Jarvimp em 3D (voxel: pixel art em cubinhos), solta no app, fundo transparente.
// Personagem original do DropQuest (aprovado 09/12/2026): lanterna de exilado com um espírito de chama dentro.
// Estados: dormindo (guia fechado: chama baixinha, olhos fechados) · acesa (guia aberto: o espírito sai pela
// janelinha) · espiar (mouse em cima) · pensar · falar · comemorar. Desenha a ~20 quadros/s dormindo e 60 acesa;
// para quando a janela está escondida. three.js (MIT) em lib/three.
import * as THREE from './lib/three/three.module.min.js';

function criar(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 300);
  const alvo = new THREE.Vector3(0, 9.5, 3);

  scene.add(new THREE.HemisphereLight('#7a6a86', '#1a1210', 0.7));
  const chave = new THREE.DirectionalLight('#e4eaff', 1.3); chave.position.set(-22, 30, 22); scene.add(chave);
  const fogo = new THREE.PointLight('#ff8a2a', 60, 30, 1.6); scene.add(fogo);

  // cubinho com a borda marcada (o "pixel" virado 3D)
  const texCubo = (borda = 0.22) => {
    const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, 32, 32); g.fillStyle = `rgba(0,0,0,${borda})`;
    g.fillRect(0, 0, 32, 2); g.fillRect(0, 30, 32, 2); g.fillRect(0, 0, 2, 32); g.fillRect(30, 0, 2, 32);
    g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(2, 2, 28, 2);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; return t;
  };
  const CUBO = new THREE.BoxGeometry(1, 1, 1), o = new THREE.Object3D(), cor = new THREE.Color();
  const voxels = (lista, mat) => {
    const m = new THREE.InstancedMesh(CUBO, mat, Math.max(1, lista.length));
    lista.forEach((v, i) => { o.position.set(v[0], v[1], v[2]); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, cor.set(v[3])); });
    return m;
  };
  // a lanterna: ferro, latão e vidro âmbar, janelinha aberta na frente, tampa em degraus e alça
  const FERRO = ['#4a3c37', '#56463f', '#3f332f'], LATAO = ['#c8963a', '#dcae4c', '#b07c2c'];
  const pick = (arr, x, y, z) => arr[Math.abs((x * 7 + y * 13 + z * 5) % arr.length)];
  const lant = [], vidro = [], R = 5;
  for (let x = -R; x <= R; x++) for (let z = -R; z <= R; z++) { lant.push([x, 0, z, pick(FERRO, x, 0, z)]); if (Math.max(Math.abs(x), Math.abs(z)) === R) lant.push([x, 1, z, pick(LATAO, x, 1, z)]); }
  for (let y = 2; y <= 12; y++) for (const [x, z] of [[-R, -R], [-R, R], [R, -R], [R, R]]) lant.push([x, y, z, pick(FERRO, x, y, z)]);
  for (let y = 2; y <= 11; y++) for (let i = -R + 1; i <= R - 1; i++) {
    const aberta = Math.abs(i) <= 2 && y >= 3 && y <= 9;
    for (const [x, z, lado] of [[i, R, 'f'], [i, -R, 't'], [R, i, 'd'], [-R, i, 'e']]) {
      if (y === 7 && lado !== 'f') { lant.push([x, y, z, pick(LATAO, x, y, z)]); continue; }
      if (lado === 'f' && aberta) continue;
      if (lado === 'f' && (Math.abs(i) === 3 || y === 2 || y === 10 || y === 11)) { lant.push([x, y, z, pick(FERRO, x, y, z)]); continue; }
      vidro.push([x, y, z, (x + y + z) % 3 === 0 ? '#ffb347' : '#e8902e']);
    }
  }
  [[12, 5, FERRO], [13, 4, FERRO], [14, 3, LATAO], [15, 2, FERRO], [16, 1, LATAO]].forEach(([y, r, pal]) => {
    for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) if (y === 12 || Math.max(Math.abs(x), Math.abs(z)) === r || r <= 2) lant.push([x, y, z, pick(pal, x, y, z)]);
  });
  lant.push([0, 17, 0, LATAO[0]]);
  for (let a = 0; a <= 32; a++) { const t = a / 32 * Math.PI, x = Math.round(Math.cos(t) * 4), y = 17 + Math.round(Math.sin(t) * 4.2); if (!lant.some(v => v[0] === x && v[1] === y && v[2] === 0)) lant.push([x, y, 0, pick(FERRO, x, y, 0)]); }
  const lanterna = new THREE.Group(); scene.add(lanterna);
  lanterna.add(voxels(lant, new THREE.MeshStandardMaterial({ map: texCubo(), roughness: 0.55, metalness: 0.35 })));
  const matVidro = new THREE.MeshStandardMaterial({ map: texCubo(0.12), roughness: 0.15, transparent: true, opacity: 0.32, depthWrite: false, emissive: '#ff7a1a', emissiveIntensity: 0.18 });
  lanterna.add(voxels(vidro, matVidro));

  // o espírito: cubinhos refeitos a cada quadro
  const MAXF = 900, chama = new THREE.InstancedMesh(CUBO, new THREE.MeshBasicMaterial({ map: texCubo(0.14), toneMapped: false }), MAXF);
  chama.instanceMatrix.setUsage(THREE.DynamicDrawUsage); chama.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAXF * 3), 3);
  const espirito = new THREE.Group(); espirito.add(chama); scene.add(espirito);
  const faiscas = new THREE.InstancedMesh(CUBO, new THREE.MeshBasicMaterial({ toneMapped: false }), 40);
  faiscas.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(120), 3); scene.add(faiscas);
  const pontos = new THREE.InstancedMesh(CUBO, new THREE.MeshBasicMaterial({ color: '#f2f2f2', toneMapped: false }), 3); scene.add(pontos);
  const C_MIOLO = new THREE.Color('#fff3c2'), C_AMAR = new THREE.Color('#ffc23a'), C_LAR = new THREE.Color('#ff6a1f'), C_VERM = new THREE.Color('#FF0037'),
    C_OLHO = new THREE.Color('#1a0c08'), C_BRILHO = new THREE.Color('#ffffff'), C_BOCA = new THREE.Color('#5a1208');
  const ruido = (x, y, t) => Math.sin(x * 1.7 + t * 6.1) * 0.5 + Math.sin(y * 0.9 - t * 4.3 + x) * 0.5;
  const lerp = (a, b, k) => a + (b - a) * k, cl = x => Math.max(0, Math.min(1, x)), suave = k => k * k * (3 - 2 * k);

  let estado = 'dormindo', t0 = 0, piscaEm = 2.5, ate = 0, depois = null;
  const st = { sobe: 0, fora: 0, olhoX: 0, olhoY: 0, fecha: 1, boca: 0, brilho: 0.45, pulo: 0, giro: 0, pensa: 0, sono: 1 };
  function alvoEstado(t, dt) {
    const e = t - t0, a = { sobe: 0, fora: 0, olhoX: 0, olhoY: 0, boca: 0, brilho: 1, pensa: 0, sono: 0 };
    if (estado === 'dormindo') { a.sono = 1; a.brilho = 0.42; }
    if (estado === 'espiar') { a.sobe = 0.7; a.olhoX = Math.sin(e * 1.6) > 0 ? 1 : -1; a.brilho = 0.8; }
    if (['acesa', 'falar', 'pensar', 'comemorar'].includes(estado)) a.fora = 1;
    if (estado === 'falar') a.boca = 1;
    if (estado === 'pensar') { a.olhoY = 1; a.olhoX = -1; a.pensa = 1; a.brilho = 0.85; }
    for (const k of Object.keys(a)) st[k] = lerp(st[k], a[k], cl(dt * (k === 'fora' ? 3.2 : 5)));
    if (estado === 'comemorar') { const c = (e % 1.6) / 1.6; st.pulo = Math.sin(Math.min(1, c / 0.55) * Math.PI) * 3; st.giro = suave(cl((c - 0.05) / 0.5)) * Math.PI * 2; }
    else { st.pulo = lerp(st.pulo, 0, cl(dt * 8)); st.giro = 0; }
    if (t > piscaEm) piscaEm = t + 2.4 + (Math.sin(t * 12.9) * 0.5 + 0.5) * 2.6;
    st.fecha = st.sono > 0.5 ? 1 : (piscaEm - t < 0.14 ? 1 : 0);
    if (ate && t > ate) { ate = 0; const d = depois; depois = null; mudar(d || 'acesa'); }
  }
  function montarChama(t) {
    let n = 0;
    const por = (x, y, z, c, s = 1) => { if (n >= MAXF) return; o.position.set(x, y, z); o.scale.setScalar(s); o.updateMatrix(); chama.setMatrixAt(n, o.matrix); chama.setColorAt(n, c); n++; };
    const esc = 1 - st.sono * 0.25, rx = 2.6 * esc, ry = 3.0 * esc, rz = 2.3 * esc, cy = 3.2, resp = 1 + Math.sin(t * 2.2) * 0.04 * (1 - st.sono);
    for (let x = -4; x <= 4; x++) for (let y = 0; y <= 12; y++) for (let z = -3; z <= 3; z++) {
      const dx = x / (rx * resp), dy = (y - cy) / (ry * resp), dz = z / rz;
      let dentro = dx * dx + dy * dy + dz * dz <= 1;
      if (!dentro && y > cy && Math.abs(z) <= 1) dentro = [-1.6, 0, 1.6].some((lx, i) => { const h = (i === 1 ? 5.2 : 3.6) * (1 - st.sono * 0.6) + ruido(i, y, t) * 0.9; const w = 1.25 * (1 - (y - cy) / (h + ry)); return Math.abs(x - lx - Math.sin(t * 3 + i + y * 0.4) * 0.5) <= w && y <= cy + ry + h - 2.4; });
      if (!dentro) continue;
      const d = Math.sqrt(dx * dx + dz * dz * 0.6), k = cl(d * 0.7 + (y / 12) * 0.9 + ruido(x, y, t) * 0.12);
      if (k < 0.35) cor.copy(C_MIOLO).lerp(C_AMAR, k / 0.35); else if (k < 0.7) cor.copy(C_AMAR).lerp(C_LAR, (k - 0.35) / 0.35); else cor.copy(C_LAR).lerp(C_VERM, cl((k - 0.7) / 0.3));
      cor.multiplyScalar(st.brilho * (0.92 + ruido(y, x, t * 1.3) * 0.08)); por(x, y, z, cor);
    }
    const zf = Math.round(rz) + 0.62, ox = Math.round(st.olhoX * 0.6), oy = Math.round(st.olhoY);
    for (const ex of [-1.5, 1.5]) {
      const x = ex + ox * 0.5;
      por(x, cy + 0.6 + oy, zf, C_OLHO);
      if (st.fecha <= 0.5) { por(x, cy + 1.6 + oy, zf, C_OLHO); por(x + 0.22 * (ex > 0 ? -1 : 1), cy + 1.85 + oy, zf + 0.35, C_BRILHO, 0.38); }
    }
    const fala = st.boca * (Math.sin(t * 17) * 0.5 + 0.5);
    if (st.sono > 0.5) { por(-0.5, cy - 1.2, zf, C_BOCA); por(0.5, cy - 1.2, zf, C_BOCA); }
    else { por(-1, cy - 1.0, zf, C_BOCA); por(0, cy - 1.3, zf, C_BOCA); por(1, cy - 1.0, zf, C_BOCA); if (fala > 0.45) { por(0, cy - 2.3, zf, C_BOCA); por(-0.6, cy - 2.0, zf, C_BOCA); por(0.6, cy - 2.0, zf, C_BOCA); } }
    o.scale.setScalar(1); chama.count = n; chama.instanceMatrix.needsUpdate = true; chama.instanceColor.needsUpdate = true;
  }
  function montarExtras(t) {
    let n = 0; const on = estado === 'comemorar';
    for (let i = 0; i < 40; i++) {
      if (!on && (i % 5 || st.sono > 0.5)) continue;
      const c = (t * 0.9 + i * 0.137) % 1, a = i * 2.39996, r = 2 + c * (on ? 8 : 3), y = espirito.position.y + 4 + c * (on ? 9 : 7);
      o.position.set(Math.cos(a) * r * (on ? 1 : 0.4) + espirito.position.x, y, Math.sin(a) * r * (on ? 1 : 0.4) + espirito.position.z);
      o.scale.setScalar((1 - c) * 0.55); o.updateMatrix(); faiscas.setMatrixAt(n, o.matrix); faiscas.setColorAt(n, cor.copy(c < 0.4 ? C_AMAR : C_LAR).multiplyScalar(st.brilho)); n++;
    }
    o.scale.setScalar(1); faiscas.count = n; faiscas.instanceMatrix.needsUpdate = true; if (n) faiscas.instanceColor.needsUpdate = true;
    let p = 0;
    for (let i = 0; i < 3; i++) { const k = cl((((t * 1.2) % 2) - i * 0.35) * 2); if (st.pensa > 0.5 && k > 0) { o.position.set(espirito.position.x - 2 + i * 2, espirito.position.y + 11 + i * 0.9, espirito.position.z); o.scale.setScalar(1.1 * k); o.updateMatrix(); pontos.setMatrixAt(p++, o.matrix); } }
    o.scale.setScalar(1); pontos.count = p; pontos.instanceMatrix.needsUpdate = true;
  }
  function medir() {
    const w = canvas.clientWidth || 120, h = canvas.clientHeight || 150;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  new ResizeObserver(medir).observe(canvas); medir();

  let ultimo = performance.now() / 1000, proximo = 0, pausado = false;
  function quadro(agoraMs) {
    requestAnimationFrame(quadro);
    if (pausado || document.hidden) return;
    const t = agoraMs / 1000;
    if (estado === 'dormindo' && st.sono > 0.95 && t < proximo) return;   // dormindo: ~20 quadros/s bastam
    proximo = t + 0.05;
    const dt = Math.min(0.05, t - ultimo); ultimo = t;
    alvoEstado(t, dt);
    // câmera em três quartos, balançando de leve
    const ang = 0.42 + Math.sin(t * 0.35) * 0.12;
    camera.position.set(Math.sin(ang) * 46, 21 + Math.sin(t * 0.5) * 1.2, Math.cos(ang) * 46); camera.lookAt(alvo);
    const foraK = suave(cl(st.fora)), dentroY = lerp(1.6, 3.2, st.sobe);
    espirito.position.set(0, lerp(dentroY, 6.5, foraK) + st.pulo + Math.sin(t * 2.2) * 0.25 * (1 - st.sono), lerp(0, 9.5, foraK));
    const paraCam = Math.atan2(camera.position.x - espirito.position.x, camera.position.z - espirito.position.z);
    espirito.rotation.y = paraCam * foraK + st.giro; espirito.scale.setScalar(lerp(0.78, 1, foraK));
    fogo.position.copy(espirito.position).add(new THREE.Vector3(0, 3, 0));
    fogo.intensity = (55 + Math.sin(t * 9) * 6 + Math.sin(t * 23) * 3) * st.brilho;
    matVidro.emissiveIntensity = 0.08 + 0.2 * st.brilho;
    lanterna.rotation.y = Math.sin(t * 0.8) * 0.05;
    montarChama(t); montarExtras(t);
    renderer.render(scene, camera);
    // onde a chama aparece no canvas (0 a 1): o balão do Jarvimp nasce dali
    const v = fogo.position.clone().project(camera); chamaTela = { x: (v.x + 1) / 2, y: (1 - v.y) / 2 };
  }
  let chamaTela = null;
  requestAnimationFrame(quadro);
  // estado temporário (falar, comemorar): volta para `depois` (ou acesa) quando acaba
  function mudar(e, dur, volta) { if (e === estado && !dur) return; estado = e; t0 = performance.now() / 1000; if (dur) { ate = t0 + dur; depois = volta || null; } else { ate = 0; depois = null; } }
  return { mudar, estado: () => estado, pausar: v => { pausado = !!v; }, chama: () => chamaTela };
}
// prende o balão (.in-cb) na chama: o rabicho e as faíscas ficam logo acima do foguinho, seguindo ele a cada quadro
function prenderBalao(cb, canvas, avatar, folga = 70) {
  if (!cb || cb._preso) return; cb._preso = true;   // um laço por balão
  const passo = () => {
    if (!cb.isConnected) { cb._preso = false; return; }
    requestAnimationFrame(passo);
    const c = avatar && avatar.chama && avatar.chama(), pai = cb.offsetParent; if (!c || !pai || document.hidden) return;
    const cr = canvas.getBoundingClientRect(), pr = pai.getBoundingClientRect(); if (!cr.width || !pr.width) return;
    const z = pr.width / pai.offsetWidth || 1;   // a tela pode estar com zoom
    const fx = (cr.left + c.x * cr.width - pr.left) / z, fy = (cr.top + c.y * cr.height - pr.top) / z;
    const esq = Math.round(fx + 6), larg = Math.max(160, Math.min(290, pai.offsetWidth - esq - 4));
    cb.style.right = 'auto'; cb.style.left = esq + 'px'; cb.style.width = larg + 'px';
    cb.style.bottom = Math.round(pai.offsetHeight - fy + folga) + 'px';
  };
  requestAnimationFrame(passo);
}
window.LanterninhaAvatar = { criar, prenderBalao };
window.dispatchEvent(new Event('lanterninha-pronta'));
