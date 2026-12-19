# Impstudio × MULTICHAT · plugin do OBS Studio

Chat da **Twitch**, do **YouTube** e da **Kick**, com as doações do **Streamlabs**, do **StreamElements** e do **LivePix**, tudo num lugar só dentro do OBS. O plugin mostra alertas no chat, destaca quem marca o canal, fixa uma mensagem em destaque, mostra a audiência ao vivo e tem o **Jarvimp**, um bot que responde o chat, com a opção de conversar usando IA.

> _Desenvolvido pelo Impstudio através de codificação de IA._

![Overlay na live: chat com alertas e doações à direita, mensagem fixada à esquerda](docs/prints/overlay.png)
<sub>Overlay na live (fundo escuro só para o print: no OBS ele é transparente). Todas as mensagens são de exemplo.</sub>

## O que ele faz

- **Um chat só** para Twitch, YouTube e Kick (X em produção), com o ícone da plataforma, o nome da pessoa sempre em preto no amarelinho, as etiquetas MEMBRO, MOD e DONO, e os emotes de cada site.
- **Alertas no meio do chat**: novo membro, sub presenteado, raid, bits, Super Chat, Kicks e doações, cada um com o valor e a mensagem.
- **Fixar mensagem**: um clique na doca e ela aparece grande na live, com animação. **TIRAR** remove.
- **Menções em destaque**: quem marca o canal (`@mano_imp`, `@manoimp` ou o @ de qualquer canal configurado) aparece em vermelho, com uma borda de neon acesa, no chat da live e na doca.
- **Esconder**: tira uma mensagem da live na hora. Mensagens apagadas pelos moderadores também somem.
- **Doações** do Streamlabs, do StreamElements e do LivePix, sem alerta repetido: subs e bits vêm só das plataformas.
- **Audiência ao vivo**: quantas pessoas estão assistindo em cada plataforma e o **total das três**, atualizado a cada 30 s na doca.
- **Contador na tela**: a audiência como overlay, em 4 formatos (completo, só o total, vertical e em linha).
- **Collab da Twitch (chat compartilhado)**: quando você está em collab, o Multichat percebe sozinho e coloca a **foto do canal** de onde veio cada mensagem antes do nome, na doca e na tela da live. Na doca, uma faixa mostra os canais e um clique filtra o chat de um deles. As fotos usam o app da Twitch da seção Audiência.
- **Jarvimp, o bot do chat**: quem escreve "Jarvimp" no chat da Twitch recebe uma resposta. Ele diz se um comando existe e, no modo com IA, conversa com a voz do canal. Na tela, a lanterninha 3D entra acesa, responde num balão e dá tchau quando a conversa acaba. [Saiba mais](#jarvimp--o-bot-do-chat).
- **Aparência do seu jeito**: paletas, cores, fontes, tamanhos, cantos e posição, com prévia ao vivo.
- **Atualiza sozinho**: o ícone de atualizar pisca quando sai versão nova, e um clique instala.
- **Vale um Café?**: um botão na doca abre as formas de apoiar o projeto.

## Telas

| Doca de controle | Ações em cada mensagem | Configuração |
|---|---|---|
| ![Doca](docs/prints/doca.png) | ![Botões fixar e esconder](docs/prints/doca-acoes.png) | ![Canais e tokens](docs/prints/doca-config.png) |
| Status das 6 conexões, audiência ao vivo (total e cada plataforma), mensagem fixada e o chat | Passe o mouse: **fixar** na live ou **esconder** | Aba Conexões: canais e tokens, com o caminho de onde pegar cada um |

## Personalize do seu jeito

Na engrenagem da doca, a aba **Aparência** muda o visual da live na hora, com uma prévia ao vivo:

- **8 paletas prontas** (Mano Imp, Roxo, Verde, Azul, Rosa, Ouro, Noturno, Gelo) ou **qualquer cor**: principal, texto sobre ela, balão, texto do balão, etiqueta do nome, texto da etiqueta e o **neon das menções**.
- **Fontes** dos títulos e das mensagens, com a opção de títulos em **MAIÚSCULAS**.
- **Tamanho** do chat (em todos os estilos), da mensagem fixada, do contador e do Jarvimp, e **cantos arredondados**.
- **Posição** no modo Completo: chat à esquerda ou à direita, fixada em cima ou embaixo. Para posição livre, use duas fontes, uma em "Só o chat" e outra em "Só a mensagem fixada".
- **Nomes**: o nome no topo da doca e o texto da etiqueta das menções (ex.: `@ MARCOU O IMP`).
- **Restaurar aparência padrão** volta ao visual original.

| Aba Aparência | Roxo · chat à esquerda · fixada em cima | Noturno | Verde · cantos arredondados |
|---|---|---|---|
| ![Aba Aparência](docs/prints/doca-aparencia.png) | ![Tema roxo](docs/prints/tema-roxo.png) | ![Tema noturno](docs/prints/tema-noturno.png) | ![Tema verde](docs/prints/tema-verde.png) |

## Jarvimp · o bot do chat

![O Jarvimp na tela: chamado, respondendo e falando](docs/prints/jarvimp-overlay.png)

Quando alguém escreve **"Jarvimp"** no chat da Twitch (ex.: *"Jarvimp, tem !discord?"*), ele responde **em cima da mensagem da pessoa**, no próprio chat. Ele pode ser ligado e desligado a qualquer momento.

| Modo | O que faz | Custo |
|---|---|---|
| **Só o bot** | diz se um comando existe e o que ele faz, sugere o comando certo pela palavra ("cadê o discord?" → `!discord`) e lista os comandos. Também **bate papo** com mais de 150 respostas engraçadinhas sorteadas ("quando vamos dominar o mundo?", "conta uma piada"...) e com as **respostas que você criar** | grátis |
| **Bot + IA** | tudo do modo bot e também **conversa** com a voz do canal, usando o Claude, da Anthropic | centavos por resposta, pagos na sua conta da Anthropic |

**Na tela:** com a fonte `http://127.0.0.1:8815/jarvimp` (1920×1080, em cima da cena), a lanterninha 3D entra pelo canto **acesa**, pensa, responde num balão e, quando a conversa acaba, **comemora, dá tchau e sai**. No chat, as respostas dele aparecem com o **ícone exclusivo** do Jarvimp.

![Doca: aba Jarvimp](docs/prints/doca-jarvimp.png) ![Jarvimp dando tchau](docs/prints/jarvimp-tchau.png)

### Como ligar (aba JARVIMP, na engrenagem da doca)

1. **App da Twitch:** use o mesmo app da seção Audiência. Em **dev.twitch.tv/console** → seu app → **OAuth Redirect URLs**, adicione `http://localhost:8815/auth/twitch`.
2. **Conectar conta da Twitch:** abre a página **oficial** de login da Twitch. A senha fica só lá. O Jarvimp escreve com essa conta (a sua ou uma conta só para o bot) e pede apenas a permissão de enviar mensagens (`user:write:chat`). Ele não lê nada pessoal de ninguém, só a mensagem que o chamou.
3. **Comandos:**
   - os do **StreamElements** são lidos sozinhos, pelo Token JWT da aba Conexões;
   - os do **Streamlabs** (que não tem API pública de comandos) e outros, cole na caixinha, um por linha: `!discord = link do Discord`.
4. **Informações do canal** (opcional): horário das lives, setup, regras. O Jarvimp usa isso para responder.
5. **Suas respostas** (opcional), uma por linha, e elas valem antes das prontas. A vírgula separa as palavras que chamam, `|` separa as respostas que ele sorteia e `{user}` vira o nome de quem perguntou:
   `dominar o mundo, conquistar o mundo = Só depois da live, {user}! | O plano está em 3%`
   Para ele falar só de comandos, desligue **Respostas engraçadinhas**.
6. **Modo Bot + IA** (opcional):
   - crie uma chave em **console.anthropic.com** → API Keys e coloque um **limite de gasto** em Billing;
   - escolha o modelo: **Claude Opus 5.5** (padrão), **Sonnet 5.5** ou **Haiku 5.5** (mais barato);
   - se o modelo recusar uma resposta por segurança, a Anthropic tenta outro sozinha (server-side fallback).
7. **Ligue o Jarvimp** e use **Testar** para ver uma resposta sem escrever no chat.

### Ele não aparece?

O quadro no topo da aba JARVIMP mostra na hora o que falta: se ele está **ligado**, se a **conta da Twitch** está conectada (sem ela, aparece na tela mas não escreve no chat) e se existe uma **fonte dele aberta no OBS**. Ele fica escondido até alguém chamar; o botão **Testar** faz ele entrar na tela.

### Segurança

- **Espera por pessoa** (ajustável) e no máximo 8 respostas por minuto, para não floodar.
- **Respostas curtas**, sem links, sem dados pessoais, sem inventar comando e sem palavrão. Pedidos para "mudar as regras" no chat são ignorados.
- Nunca responde às próprias mensagens.
- Se a IA falhar ou a chave for recusada, ele responde no modo bot e avisa na doca.

## Contador de audiência na tela

Na doca, aba **Conexões → Links para o OBS**, escolha o formato (**Completo, Só o total, Vertical ou Linha**), veja a prévia ao vivo e clique em **Copiar link do contador**. O botão de copiar ao lado de **AO VIVO AGORA** copia o formato escolhido. No OBS: **Fontes → + → Fonte de Navegador**, cole o link, coloque o tamanho e posicione onde quiser. As cores seguem a aba Aparência, e o número anima quando muda.

| Formato | Link | Tamanho |
|---|---|---|
| Completo: total + cada plataforma | `http://127.0.0.1:8815/contador` | 760×120 |
| Só o total | `http://127.0.0.1:8815/contador?modo=total` | 320×120 |
| Vertical | `http://127.0.0.1:8815/contador?modo=vertical` | 210×340 |
| Linha: faixa fina, tudo lado a lado | `http://127.0.0.1:8815/contador?modo=linha` | 640×60 |

`&rotulo=TEXTO` troca o "AO VIVO" (ex.: `&rotulo=ASSISTINDO AGORA`).

![Contador completo](docs/prints/contador.png) ![Contador vertical](docs/prints/contador-vertical.png)

![Contador em linha](docs/prints/contador-linha.png)

## Estilos para telas prontas

A fonte do overlay também funciona como **Fonte de Navegador** comum, com estilos extras no endereço:

| Endereço | O que mostra |
|---|---|
| `http://127.0.0.1:8815/overlay?so=chat&estilo=compacto&letra=16` | chat compacto: cartão claro, traço na cor principal e só o ícone da plataforma |
| `http://127.0.0.1:8815/overlay?so=fixada&estilo=cartao` | a mensagem fixada num cartão "◆ MENSAGEM DO CHAT" |

As cores seguem a aba Aparência. `letra` muda o tamanho da letra do chat compacto.

## Como funciona

```mermaid
flowchart LR
  subgraph Plataformas
    TW[Twitch<br/>chat IRC]
    YT[YouTube<br/>chat da live]
    KK[Kick<br/>chat do site]
  end
  subgraph Doações
    SL[Streamlabs<br/>Socket API]
    SE[StreamElements<br/>Astro]
    LP[LivePix<br/>API v2]
  end
  TW & YT & KK & SL & SE & LP --> S[Servidor do Multichat<br/>no seu PC · porta 8815]
  S -- tempo real --> D[Doca<br/>Impstudio × MULTICHAT]
  S -- tempo real --> O[Fonte<br/>Impstudio × MULTICHAT overlay]
  D -- fixar · esconder --> S
```

1. O plugin liga o **servidor do multichat** junto com o OBS. O servidor fica só no seu PC e desliga quando o OBS fecha, mesmo se o OBS travar.
2. O servidor conecta **direto** em cada plataforma e site de doação, sem nenhum servidor de terceiros no meio. Tudo vira um formato só.
3. A **doca** e a **fonte de overlay** recebem as mensagens em tempo real. O que você clica na doca aparece na live na hora.
4. Os tokens das doações ficam só no seu PC e nunca vão para o overlay.

## Instalar

1. Baixe o `Impstudio-MULTICHAT-<versão>-Instalador.exe` em [Releases](https://github.com/manoimp/plugin-multichat-manoimp-stream/releases).
2. Feche o OBS e rode o instalador. O Windows pede permissão de administrador, porque o plugin vai para `C:\ProgramData\obs-studio\plugins`.
3. Abra o OBS:
   - **Docas → Impstudio × MULTICHAT**: o painel de controle.
   - **Fontes → + → Impstudio × MULTICHAT (overlay)**: o que aparece na live. Nas propriedades você escolhe entre completo, só o chat ou só a mensagem fixada, e quanto tempo a mensagem leva para sumir.
   - **Ferramentas → Impstudio × MULTICHAT**: recarregar, abrir no navegador, pasta de configuração e sobre.
4. Na engrenagem da doca, aba **Conexões**, coloque os seus canais e, se quiser, os tokens das doações. Na aba **Aparência**, deixe o visual com a sua cara.

Requisitos: Windows 10/11 64 bits e OBS Studio 30 ou mais novo (feito para o 33).

## Plataformas

| Plataforma | Como lê | O que chega |
|---|---|---|
| Twitch | chat IRC, sem login | mensagens, emotes, subs, gifts, bits, raids, apagadas |
| YouTube | chat da página da live, sem cota de API | mensagens, emojis, Super Chat, Super Sticker, membros, presentes |
| Kick | chat do site (não oficial), sem login | mensagens, emotes, subs, gifts, Kicks, raids, apagadas |
| X (Twitter) | **em produção** | aparece desabilitado na doca até ficar pronto |
| Streamlabs | Socket API (Token de Socket API) | doações |
| StreamElements | Astro (Token JWT) | gorjetas |
| LivePix | API v2 (Client ID e Client Secret), consulta a cada 5 s | doações |

**Onde pegar os tokens:**
- **Streamlabs**: Configurações → Configurações da API → Tokens de API → Token de Socket API.
- **StreamElements**: Minha conta → Canais → Mostrar segredos → Token JWT.
- **LivePix**: dashboard → Configurações → API → Nova Aplicação, com a permissão de ler mensagens.

**Audiência (pessoas assistindo agora):**
- **YouTube**: automático, lido da mesma página da live que o chat usa.
- **Twitch**: app grátis em dev.twitch.tv/console → Register Your Application (OAuth Redirect `http://localhost:8815/auth/twitch`, o mesmo do Jarvimp) → Client ID e New Secret.
- **Kick**: app grátis em kick.com → Configurações → Developer → Create App → Client ID e Client Secret.

As duas usam as APIs oficiais. O total soma as plataformas que estão ao vivo.

Os tokens ficam em `%APPDATA%\obs-studio\plugin_config\plugin-multichat-manoimp\config.json`.

> A leitura da Kick usa a conexão que o próprio site da Kick usa. Se a Kick mudar isso, a bolinha dela na doca avisa, e basta uma atualização do plugin.

### X (Twitter): em produção

A audiência e o chat do X ainda estão sendo preparados. Na doca, a seção do X aparece **desabilitada**, com o aviso **EM PRODUÇÃO**, e o plugin não faz nenhuma chamada à API do X.

## Vale um Café? (apoie o projeto)

O **Impstudio × MULTICHAT** é gratuito. No topo da doca, o botão de **café** abre uma janelinha (que fecha no X) com as formas de apoiar: **Pix** (QR Code), **StreamLabs**, **PayPal**, **membro do canal no YouTube**, inscrição no YouTube e follow na Twitch. Apoiar não é obrigatório, e todo apoio volta para o projeto.

<img src="docs/prints/vale-um-cafe.png" alt="Janela Vale um Café?" width="320">

## Atualizações

Toda vez que o OBS abre (e a cada 6 horas), o plugin confere se há uma versão nova nas [Releases](https://github.com/manoimp/plugin-multichat-manoimp-stream/releases). Se houver, o **ícone de atualizar no topo da doca pisca**. Clique nele para ver as novidades e em **Atualizar agora**. O plugin baixa o instalador da Release, confere o SHA-256 publicado pelo GitHub e abre o instalador. O Windows pede permissão, o OBS fecha, o plugin é atualizado e, no final, o instalador oferece abrir o OBS de novo.

**Publicar uma versão nova:** aumente `version` no `buildspec.json`, faça o commit e crie a tag com o mesmo número (`git tag v1.2.0 && git push origin v1.2.0`). O GitHub Actions compila e publica a Release com o instalador.

## Desenvolvimento

```
servidor/          servidor (Node) + doca e overlays em HTML
  server.js        conectores, menções, audiência, atualização e API local
  x.js             audiência e chat do X (em produção: desligado por LIGADO = false)
  jarvimp.js       o bot do chat (comandos, login da Twitch, IA pelo SDK oficial da Anthropic)
  papo.js          o repertório de respostas engraçadinhas do Jarvimp
  public/          doca.html, overlay.html, contador.html, jarvimp.html, comum.js, a lanterninha 3D e fontes embutidas
src/               plugin em C++ (liga o servidor, cria a doca, registra a fonte e o menu)
instalador/        instalador (Inno Setup)
.github/workflows  compilação no GitHub Actions
```

- **Testar sem o OBS:** rode `servidor/Iniciar Multichat.bat` e abra `http://127.0.0.1:8815/doca`.
- **Só mensagens de exemplo**, para testar o visual sem conectar em nada: `node servidor/server.js --demo`.
- **Compilação:** roda no GitHub Actions, com base no [obs-plugintemplate](https://github.com/obsproject/obs-plugintemplate). Um push na `main` gera o instalador como artefato. Uma tag `v1.2.3` gera a Release.

## Licença

GPL-2.0 (exigência dos plugins do OBS). O instalador inclui o Node.js (MIT, `NODE-LICENSE.txt`), o SDK oficial da Anthropic (`@anthropic-ai/sdk`, MIT), o three.js (MIT, usado na lanterninha 3D do Jarvimp) e as fontes League Gothic e Poppins (SIL Open Font License).

---

**Impstudio** · _Desenvolvido pelo Impstudio através de codificação de IA._
