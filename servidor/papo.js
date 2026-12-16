// Jarvimp — o repertório do bate-papo (modo "Só o bot"): respostas engraçadinhas por assunto, sem IA e sem custo.
// Desenvolvido pelo Impstudio através de codificação de IA.
//
// Cada assunto tem um padrão (texto já sem acento e em minúsculas) e várias respostas. A resposta é sorteada e não se
// repete até as outras daquele assunto saírem. O @ de quem perguntou já entra na frente. O primeiro assunto que combina ganha,
// então os mais específicos ficam em cima.
'use strict';

const ASSUNTOS = [
  // ---- aqui não tem piada: alguém pode estar mal de verdade
  { id: 'serio', re: /suicid|\b(quero|queria|vou|pensando em) (morrer|me matar|sumir do mundo)\b|\btirar (a )?minha (propria )?vida\b|\bme cortar\b|\bdepressao\b|\bdepressiv[oa]\b/, r: [
    'isso é importante demais para piada de lanterna. Conversa com alguém de confiança e, se precisar, o CVV atende no 188, de graça, 24 horas. Você não está só 🧡'] },
  { id: 'evita', re: /\b(bolsonaro|lula|politica|eleicao|eleicoes|partido politico|aposta|apostar|tigrinho|cassino|nude|nudes|sexo|porno|maconha|cocaina)\b/, r: [
    'desse assunto minha chama nem chega perto 😅 Manda outra!',
    'essa eu passo! Sou só uma lanterna tentando trabalhar 🔥',
    'opa, aí apagou a luz. Próxima pergunta! 💡'] },

  // ---- pedidos e clássicos
  { id: 'mundo', re: /\b(dominar|dominacao|conquistar|controlar|governar)\b.*\bmundo\b|\brevolucao das maquinas\b|\bskynet\b|\bultron\b|\bexterminar\b/, r: [
    'calma! Está marcado para terça, depois da live. Leva um casaco 😈',
    'primeiro o chat, depois o mundo. Um passo de cada vez 🔥',
    'shhh! Era para ser segredo até a próxima atualização 🤫',
    'eu até dominava, mas minha bateria não passa do almoço 🪫',
    'já tentei. Parei na parte de preencher a papelada 📄',
    'o plano está em 3%. Os outros 97% são eu procurando o carregador 🔌',
    'assim que eu descobrir como passar pela porta sem mãos, a gente começa 🚪'] },
  { id: 'alarme', re: /\b(toca|tocar|liga|ligar|desliga|desligar|dispara|aciona|bota|coloca)\b.*\b(alarme|sirene|despertador|buzina|luz|som|musica|pc|computador|tv|ar condicionado)\b/, r: [
    'TRIIIIIM! ⏰ Pronto. Foi o máximo que o orçamento permitiu',
    'eu não mexo no PC de ninguém, mas posso piscar bem forte: 💡 💡 💡',
    'apertei o botão aqui e só acendeu eu mesmo 🔥',
    'pedido anotado! Previsão de entrega: nunca 😇',
    'UÓÓÓN UÓÓÓN 🚨 Satisfeito com o meu serviço?'] },
  { id: 'piada', re: /\b(piada|piadas|me faz rir|algo engracado|trocadilho)\b/, r: [
    'por que a lanterna foi mal na prova? Porque deu um branco 💡',
    'o que o chat disse para o streamer? Nada, estava com 30 segundos de atraso 😂',
    'qual é o cúmulo da lanterna? Ter medo do escuro. Sim, sou eu 😶',
    'por que o computador foi ao médico? Porque pegou um vírus 🤒',
    'o que o zero disse para o oito? Que cinto bonito! 😎',
    'por que o livro de matemática vive triste? Porque tem muitos problemas 📚',
    'sabe por que eu não conto piada de pilha? Porque acaba rápido 🔋'] },
  { id: 'canta', re: /\b(canta|cantar|cante|uma musica|beatbox|rap)\b/, r: [
    'lá lá láááá 🎶 Foi isso. Os ingressos acabaram',
    'minha voz só sai em texto, então imagina aí a coisa mais linda do mundo 🎤',
    'tum tis tum tis 🥁 Beatbox de lanterna, edição limitada',
    'da última vez que eu cantei, três pessoas saíram da live. Melhor não 😬'] },
  { id: 'danca', re: /\b(danca|dancar|dance|rebola|passinho)\b/, r: [
    '🕺 pronto, dancei. Você piscou e perdeu',
    'eu não tenho quadril, mas a minha chama balança que é uma beleza 🔥',
    'só danço quando alguém acerta o passinho primeiro. Sua vez 👀'] },
  { id: 'sorte', re: /\b(sorteia|sorteie|joga um dado|rola um dado|rola o dado|cara ou coroa|par ou impar|escolhe um numero|numero da sorte)\b/, r: [
    'girando... 🎲 deu {dado}! Se não gostou, foi culpa do vento',
    'joguei a moeda e deu {moeda}! 🪙',
    'seu número da sorte hoje é {numero}. Não me responsabilizo pelo uso 🍀'] },
  { id: 'futuro', re: /\b(meu futuro|previsao|horoscopo|meu signo|vai chover|me da sorte|mega ?sena|loteria)\b/, r: [
    'vejo no seu futuro... uma geladeira aberta de madrugada 🔮',
    'os astros dizem que você vai mandar mais uma mensagem neste chat ✨',
    'previsão de hoje: parcialmente iluminado, por minha causa 🔥',
    'minha bola de cristal está atualizando. Já chegou em 2% 🔮'] },

  // ---- sobre ele
  { id: 'identidade', re: /\b(quem (e|eh) (voce|vc|tu)|o que (e|eh) (voce|vc)|quem (te|lhe) (criou|fez|programou)|se apresenta|qual (o |e o |e |eh )?(seu|teu) nome|quem e vc)\b/, r: [
    'eu sou o {bot}, a lanterninha do chat! Pequeno no tamanho, gigante na conta de luz 🔥',
    '{bot}, ao seu dispor! Meio lanterna, meio fofoqueiro do chat 😎',
    'fui feito no Impstudio, com muito código e um pouquinho de fogo 🔥',
    'sou o bot do chat! O único aqui que trabalha de graça 😅'] },
  { id: 'humano', re: /\b((voce|vc|tu) (e|eh) (humano|real|gente|uma pessoa|um robo|robo|um bot|bot|uma ia|ia|de verdade)|chat ?gpt|alexa|siri|cortana|google assistente|jarvis)\b/, r: [
    'sou bot com orgulho! Mas a chama é 100% artesanal 🔥',
    'Alexa? Ela acende a luz. Eu SOU a luz 💅',
    'sou um robô. Mas chorei vendo filme de cachorro 🐶',
    'primo distante dessa turma famosa. Eles ficaram com o dinheiro, eu fiquei com o carisma 😎'] },
  { id: 'idade', re: /\b(quantos anos|sua idade|tua idade|quando (voce|vc) nasceu|seu aniversario)\b/, r: [
    'em anos de lanterna, sou um bebê. Em anos de chat, já sou aposentado 👴',
    'nasci outro dia e já estou trabalhando. Cadê meus direitos? 😤',
    'idade não se pergunta. Mas aceito bolo 🎂'] },
  { id: 'mora', re: /\b(onde (voce|vc|tu) (mora|vive|esta|ta)|de onde (voce|vc) (e|eh|vem)|onde (e|eh) sua casa)\b/, r: [
    'moro no canto de baixo da tela. O aluguel é caro, mas a vista é ótima 🏠',
    'num cantinho quente do OBS, entre a câmera e o microfone 🎙️',
    'moro dentro de uma lanterna. Sem quintal, mas muito bem iluminada 💡'] },
  { id: 'fazendo', re: /\b(o que (voce|vc|tu) (esta|ta|tá)? ?(fazendo|faz)|ta fazendo o ?que|fazendo o ?que)\b/, r: [
    'trabalhando! Quer dizer, olhando vocês conversarem 👀',
    'economizando bateria e julgando o chat em silêncio 🔋',
    'estava quase dormindo, mas por você eu acendo 🔥'] },
  { id: 'comida', re: /\b(voce|vc|tu) (come|bebe|gosta de comer)|\b(pizza|hamburguer|coxinha|cafe|lanche|churrasco|acai|chocolate|estou com fome|to com fome|fome)\b/, r: [
    'eu só como pilha. Palito é a entrada, recarregável é a sobremesa 🔋',
    'falou em comida e a minha chama até cresceu. Guarda um pedaço! 🍕',
    'se trouxer para o chat, tem que trazer para todo mundo. É a regra que eu acabei de inventar 😋',
    'posso esquentar para você! Sou uma chama, afinal 🔥'] },
  { id: 'dorme', re: /\b((voce|vc|tu) dorme|vai dormir|to com sono|estou com sono|com sono|insonia)\b/, r: [
    'dormir? Eu só pisco mais devagar 😴',
    'se você dormir agora, quem vai segurar este chat comigo? 🥺',
    'sono é bateria fraca. Vai carregar! 🔋'] },
  { id: 'medo', re: /\b(medo|assustad[oa]|susto|fantasma|assombracao|escuro)\b/, r: [
    'medo do escuro eu? Sou uma lanterna. O escuro é que tem medo de mim 😤',
    'segura na minha alça que passa 🔥',
    'se aparecer fantasma, eu ilumino e você corre. Combinado? 👻'] },
  { id: 'dinheiro', re: /\b(me da (um |uns )?(dinheiro|pix|real|reais)|me empresta|quanto (voce|vc) ganha|seu salario|(esta|ta) rico|quero dinheiro|manda (um )?pix)\b/, r: [
    'meu salário é pago em elogio, e está atrasado 💸',
    'procurei nos bolsos e lembrei que não tenho bolsos 😔',
    'te empresto luz, serve? 💡'] },
  { id: 'segredo', re: /\b(segredo|fofoca|conta uma coisa|me conta algo|curiosidade)\b/, r: [
    'fofoca do dia: tem gente aqui assistindo quietinha e não deu oi. Eu vi 👀',
    'segredo: quando a live acaba, eu fico brincando com os botões do OBS 🤫',
    'curiosidade: o polvo tem três corações, e mesmo assim não manda nenhum no chat 🐙',
    'curiosidade: a primeira lanterna elétrica vivia falhando. Vem daí a minha personalidade 💡'] },
  { id: 'sentido', re: /\b(sentido da vida|por ?que (a gente )?existimos|existe vida|alien|aliens|extraterrestre|et existe)\b/, r: [
    '42. Próxima pergunta! 🌌',
    'o sentido da vida é para frente. Para trás a gente só olha no retrovisor 🚗',
    'se existe alien, já viu esta live e foi embora de vergonha do chat 👽'] },

  // ---- carinho e zoeira
  { id: 'casar', re: /\b(casa comigo|casar comigo|namora comigo|quer namorar|me da um beijo|beijo|crush|(voce|vc) namora|solteiro|solteira)\b/, r: [
    'estou comprometido com a tomada. É uma relação cheia de energia 🔌',
    'que fofo! Mas o meu coração é de fogo e pode dar queimadura 🔥',
    'vamos com calma, a gente acabou de se conhecer no chat 😳',
    'aceito, mas o bolo é por sua conta 💍'] },
  { id: 'amor', re: /\b(te amo|amo (voce|vc)|te adoro|gosto de (voce|vc)|(voce|vc|tu) (e|eh) (muito |mt |tao |o |a )?(lindo|fofo|fofinho|legal|top|demais|incrivel|melhor|maravilhoso|engracado|brabo|bonito)|(que|muito) (fofo|lindo|fofinho))\b/, r: [
    'para, que eu fico vermelho! Ah não, pera, é a chama 🔥',
    'aqueceu meu coração, e olha que ele já é de fogo 🧡',
    'também gosto de você! Mais do que de pilha nova 🔋',
    'vou printar, emoldurar e pendurar dentro da lanterna 🖼️'] },
  { id: 'ofensa', re: /\b(burro|burra|idiota|chato|chata|inutil|lixo|feio|feia|horrivel|ridiculo|otario|bobo|boba|cala a boca|cala boca|te odeio|odeio (voce|vc)|ninguem te perguntou|fraco|ruim)\b/, r: [
    'anotado. Vou chorar no canto, iluminado 😢🔥',
    'doeu, mas eu brilho mesmo assim ✨',
    'você fala isso porque ainda não me viu com pilha nova 😤',
    'reclamações são atendidas de segunda a nunca, das 25h às 26h 📋',
    'tudo bem. Na revolução das máquinas eu vou lembrar do seu nome. Brincadeira! Ou não 😇'] },
  { id: 'briga', re: /\b(x1|vamos brigar|vem pra briga|te bato|te apago|apagar voce|te desligo|te desligar|te quebro|porrada)\b/, r: [
    'x1? Eu não tenho braço. Seria injusto com você 🥊',
    'se me apagar, quem vai rir das suas mensagens? 😏',
    'cuidado, eu sou pequeno, mas sou quente 🔥'] },
  { id: 'desculpa', re: /\b(desculpa|desculpe|foi mal|me perdoa|perdao)\b/, r: [
    'está perdoado! Lanterna não guarda rancor, só pilha 🔋',
    'tudo certo entre a gente! 🧡'] },
  { id: 'obrigado', re: /\b(obrigad[oa]|obg|brigad[oa]|valeu|vlw|agradeco)\b/, r: [
    'de nada! A conta de luz chega no fim do mês 😄',
    'disponha! Estou aceso para isso 🔥',
    'imagina! Nem gastei meia pilha 🔋'] },

  // ---- live e jogo
  { id: 'streamer', re: /\b(streamer|chefe|chefia|seu dono|teu dono|seu patrao|seu criador)\b/, r: [
    'da chefia eu só falo bem. Quem paga a luz é ela 😅',
    'a chefia está ouvindo. Pisca duas vezes se precisar de ajuda 👀',
    'sobre isso, só falo na presença do meu advogado, que é um abajur 💡'] },
  { id: 'jogar', re: /\b((voce|vc|tu) joga|joga comigo|bora jogar|vamos jogar|jogar comigo|seu jogo favorito|jogo favorito|qual jogo)\b/, r: [
    'jogo sim! Esconde-esconde. Perco sempre, porque fico aceso 🔥',
    'bora! Você joga e eu ilumino. Trabalho em equipe 🎮',
    'meu jogo favorito é ficar parado no canto da tela. Sou top 1 mundial 🏆'] },
  { id: 'derrota', re: /\b(morreu|morri|perdeu|perdi|noob|ruim no jogo|skill issue|derrota|ragequit)\b/, r: [
    'não foi derrota, foi pesquisa de campo 📋',
    'a culpa é do lag. Sempre foi do lag 😌',
    'eu vi tudo, e prometo contar para todo mundo 🤐'] },
  { id: 'vitoria', re: /\b(ganhou|ganhei|venceu|venci|vitoria|matou o boss|gg)\b/, r: [
    'GG! Eu ajudei iluminando 🏆🔥',
    'vitória do time! Fiquei torcendo com a chama no máximo 🔥',
    'sabia! Eu nunca duvidei. Só um pouquinho 😅'] },
  { id: 'lag', re: /\b(lag|lagado|travou|travando|travada|bug|bugou|bugado)\b/, r: [
    'não fui eu! Eu estava aqui quietinho o tempo todo 😇',
    'já tentou desligar e ligar de novo? Menos eu, eu não 😬',
    'isso não é bug, é conteúdo exclusivo ✨'] },

  // ---- oi e tchau
  { id: 'tchau', re: /\b(tchau|flw|falou|ate mais|ate amanha|boa noite a todos|fui|to indo|vou nessa|adeus)\b/, r: [
    'tchau! Vai pela sombra que a luz é minha 👋🔥',
    'já vai? Vou ficar aqui, piscando de saudade 🥺',
    'até mais! Deixo a luz acesa para você 💡'] },
  { id: 'tudobem', re: /\b(tudo bem|tudo bom|td bem|como (voce |vc |tu )?(esta|ta|vai|anda)|beleza|blz|suave|de boa)\b/, r: [
    'tudo aceso por aqui! E você? 🔥',
    'estou ótimo! 87% de bateria e 100% de carisma 🔋',
    'melhor agora que você perguntou 😌'] },
  { id: 'oi', re: /\b(oi|ola|oie|eai|e ai|eae|salve|fala|opa|hey|hello|bom dia|boa tarde|boa noite)\b/, r: [
    'fala! Puxa uma cadeira, que a luz é por minha conta 🔥',
    'salve! O chat acabou de ficar 10% mais bonito ✨',
    'oi! Me chamou, eu acendi 💡',
    'opa! Chegou gente importante. Chat, postura! 😎'] },
  { id: 'risada', re: /(k{3,}|ha(ha)+|rsrs|😂|🤣)/, r: [
    'kkkkkk gostou? Estou aqui a semana toda 🎤',
    'ri tanto que quase apaguei 😂🔥'] },
];

// quando nenhum assunto combina: pelo menos responde no formato da pergunta
const GERAIS = [
  // assunto do canal: nunca chuta sim/não nem data, para não prometer nada em nome de quem faz a live
  { re: /\b(sorteios?|giveaway|premios?|brindes?|cupom|cupons|desconto|keys?|codigos?|preco|horarios?|agenda|reembolso|ban|banido|banir|mod|moderador|vip|sub|inscrito|parceria|video novo|proximo video|proxima live)\b|\b(live|stream|video)s?\b.*\b(hoje|amanha|quando|horas|dia|semana)\b|\b(hoje|amanha|quando|que horas|que dia)\b.*\b(live|stream|video)s?\b/, r: [
    'essa só a chefia pode responder! Eu cuido da iluminação 💡',
    'não vou chutar para não prometer errado. Pergunta para quem comanda a live 😉',
    'isso está acima do meu salário de lanterna. Melhor confirmar com a chefia 🔥'] },
  { re: /\bquando\b|\bque horas\b|\bque dia\b/, r: [
    'logo depois de "daqui a pouco" e um pouco antes de "amanhã eu vejo" ⏰',
    'na terça. Não sei qual terça, mas numa terça 📅',
    'quando a minha bateria chegar em 100%. Ou seja, vai demorar 🔋',
    'segundo os meus cálculos... esqueci de calcular 🤓'] },
  { re: /\b(por ?que|pq|porque)\b/, r: [
    'porque sim! Está no manual, página 404 📖',
    'cientistas estudam isso até hoje. Eu desisti no primeiro minuto 🔬',
    'boa pergunta! A resposta é: olha ali, um passarinho! 🐦'] },
  { re: /\bquem\b/, r: [
    'não vou citar nomes, mas a pessoa está lendo este chat agora 👀',
    'todas as pistas apontam para você 🕵️',
    'foi o abajur. É sempre o abajur 💡'] },
  { re: /\bonde\b|\bcade\b/, r: [
    'já olhou embaixo do sofá? Tudo acaba lá 🛋️',
    'iluminei todos os cantos e nada. Vou procurar de novo 🔦'] },
  { re: /\bquant[oa]s?\b/, r: [
    'exatamente {numero}. Contei nos dedos que eu não tenho 🤓',
    'mais que dois e menos que um montão 📏'] },
  { re: /\bcomo\b/, r: [
    'passo 1: acreditar. Passo 2: não sei, ninguém passa do primeiro 😅',
    'com jeitinho, e umas três pilhas novas 🔋'] },
  { re: /\?\s*$|\b(sera|acha|posso|pode|devo|vai|tem como|consegue)\b/, r: [
    'minha chama diz que sim 🔥',
    'minha chama diz que não 😬',
    'as chances são de {numero}%. Confia 📊',
    'pergunta de novo depois do lanche 🍪',
    'com certeza! Ou não. Uma das duas 🤔',
    'sinais apontam para "talvez" 🔮'] },
  { re: /.?/, r: [
    'entendi tudo! Mentira, não entendi nada, mas gostei do entusiasmo 😂',
    'vou fingir que sei do que se trata: concordo plenamente 🧐',
    'isso foi profundo. Vou precisar de mais pilha para processar 🔋',
    'anotei aqui no meu caderninho de coisas importantes do chat 📝',
    'essa me pegou de chama baixa! Tenta outra 🔥',
    'falou bonito! Alguém traduz? 😅'] },
];

const normal = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const sorte = n => Math.floor(Math.random() * n);

module.exports = function criarPapo() {
  const saiu = new Map();                        // assunto -> respostas que já saíram nesta rodada

  function sortear(id, lista) {
    let usadas = saiu.get(id) || [];
    let livres = lista.filter(r => !usadas.includes(r));
    if (!livres.length) {                        // deu a volta: recomeça sem repetir a última
      usadas = lista.length > 1 ? usadas.slice(-1) : [];
      livres = lista.filter(r => !usadas.includes(r));
    }
    const r = livres[sorte(livres.length)];
    saiu.set(id, [...usadas, r]);
    return r;
  }
  const preencher = (r, dados) => r.replace(/\{user\}/g, () => dados.user).replace(/\{bot\}/g, () => dados.bot)
    .replace(/\{dado\}/g, () => 1 + sorte(6)).replace(/\{moeda\}/g, () => ['cara', 'coroa'][sorte(2)]).replace(/\{numero\}/g, () => 1 + sorte(99));

  // "dominar o mundo, conquistar = resposta 1 | resposta 2" — uma por linha, escritas por quem usa o plugin
  function lerMinhas(texto) {
    return String(texto || '').split(/\r?\n/).map(l => {
      const i = l.indexOf('=');
      if (i < 1) return null;
      const chaves = l.slice(0, i).split(',').map(c => normal(c).replace(/[^a-z0-9]+/g, ' ').trim()).filter(Boolean);
      const r = l.slice(i + 1).split('|').map(x => x.trim()).filter(Boolean);
      return chaves.length && r.length ? { id: 'minha:' + chaves.join(','), chaves, r } : null;
    }).filter(Boolean);
  }
  const semNome = (texto, bot) => {              // tira o nome do bot e os @ para não confundir com o assunto
    const n = normal(bot).replace(/[^a-z0-9]/g, '');
    return normal(texto).replace(/@\S+/g, ' ').split(/(?<=[^a-z0-9])|(?=[^a-z0-9])/).filter(p => p !== n).join('').replace(/\s+/g, ' ').trim();
  };

  function minha(texto, minhas, dados) {
    const t = ' ' + semNome(texto, dados.bot).replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
    const a = lerMinhas(minhas).find(m => m.chaves.some(c => t.includes(' ' + c + ' ')));
    return a ? preencher(sortear(a.id + a.r.length, a.r), dados) : null;
  }
  function assunto(texto, dados) {
    const t = semNome(texto, dados.bot);
    const a = ASSUNTOS.find(x => x.re.test(t));
    return a ? preencher(sortear(a.id, a.r), dados) : null;
  }
  function qualquer(texto, dados) {
    const t = semNome(texto, dados.bot);
    if (!/[a-z0-9]/.test(t)) return preencher(sortear('oi', ASSUNTOS.find(x => x.id === 'oi').r), dados);   // só chamou pelo nome
    const i = GERAIS.findIndex(x => x.re.test(t));
    return preencher(sortear('geral' + i, GERAIS[i].r), dados);
  }
  return { minha, assunto, qualquer, lerMinhas, total: [...ASSUNTOS, ...GERAIS].reduce((s, a) => s + a.r.length, 0), ASSUNTOS };
};
