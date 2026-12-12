# Mano Imp Multichat (etapa 1 · protótipo)

Junta o chat da **Twitch**, do **YouTube** e da **Kick** num lugar só: doca de controle no OBS + overlay na live.
Visual das Streams: vermelho #FF0037, branco gelo, preto, League Gothic + Poppins. Kick em verde #53FC18.

## Ligar
Dê dois cliques em `Iniciar Multichat.bat` (precisa do Node instalado). Deixe a janela aberta durante a live.

## Colocar no OBS
1. **Doca de controle**: Docas → Doca de navegador personalizada → nome `Mano Imp Chat`, URL `http://127.0.0.1:8815/doca`
2. **Overlay** (Fonte de Navegador 1920×1080): `http://127.0.0.1:8815/overlay`
   - só o chat: `http://127.0.0.1:8815/overlay?so=chat` (fonte do tamanho da coluna, ex. 520×900)
   - só a mensagem fixada: `http://127.0.0.1:8815/overlay?so=fixada` (ex. 840×500)
   - `&sumir=40` faz cada mensagem sumir depois de 40 s
3. A voz sai pelo áudio do PC (vozes do Windows em PT-BR); o OBS pega pelo Áudio da Área de Trabalho.

## Na doca
- Passe o mouse numa mensagem: **fixar** na live, **ler** em voz alta, **esconder** da live.
- **TIRAR** remove a fixada. **Ler todas** / **Ler alertas** ligam a voz automática. **+ Exemplo** manda mensagens de teste.
- Engrenagem: troca os canais (deixe em branco para desligar uma plataforma).

## Estado de cada plataforma (12/12/2026)
| Plataforma | Como lê | Estado |
|---|---|---|
| Twitch | chat IRC por WebSocket, sem login | funcionando (mensagens, emotes, subs, gifts, bits, raids, apagadas) |
| YouTube | chat da página da live, sem cota de API | funcionando (mensagens, emojis, Super Chat, Super Sticker, membros, presentes) |
| Kick | chat do próprio site (Pusher, chave nova `34bf7a0ff419a2a775b9`), sem login | funcionando (mensagens, emotes, subs, gifts, Kicks, raids, apagadas). Não é oficial: se a Kick trocar a chave de novo, a doca avisa e é só atualizar `KICK_PUSHER` no server.js |

## Doações (Streamlabs, StreamElements, LivePix)
Só doações e gorjetas vêm desses sites. Subs, bits, raids e Super Chat já chegam direto das plataformas, e assim nenhum alerta aparece repetido.
Cole os tokens na engrenagem da doca. Eles ficam só em `config.json` neste PC e nunca vão para a doca nem para o overlay. Campo vazio mantém o token salvo; o **×** desliga o site.

| Site | Onde pegar | Como conecta |
|---|---|---|
| Streamlabs | Configurações → Configurações da API → Tokens de API → **Token de Socket API** | tempo real (Socket API) |
| StreamElements | Minha conta → Canais → Mostrar segredos → **Token JWT** | tempo real (Astro, tópico `channel.tips`) |
| LivePix | dashboard → Configurações → API → **Nova Aplicação** (Client ID + Client Secret, permissão de ler mensagens) | confere as mensagens novas a cada 5 s (o LivePix não tem tempo real) |

Testado em 12/12/2026: os três servidores responderam e recusaram um token falso, como esperado. Ainda falta testar com os tokens de verdade e uma doação real.

## Próximas etapas
- Kick pela API oficial (webhook + ngrok), se a conexão do site quebrar de novo.
- Alertas oficiais da Twitch (follows) pelo EventSub, com login.
- Empacotar como **plugin nativo do OBS** com instalador (doca e fonte próprias, sem precisar abrir o .bat).
