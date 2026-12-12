# Impstudio × MULTICHAT · plugin do OBS Studio

Chat da **Twitch**, do **YouTube** e da **Kick**, com as doações do **Streamlabs**, do **StreamElements** e do **LivePix**, tudo num lugar só dentro do OBS. O plugin mostra alertas no chat, destaca quem marca o canal e fixa uma mensagem em destaque na live.

> _Desenvolvido pelo Impstudio através de codificação de IA._

![Overlay na live: chat com alertas e doações à direita, mensagem fixada à esquerda](docs/prints/overlay.png)
<sub>Overlay na live (fundo escuro só para o print: no OBS ele é transparente). Todas as mensagens são de exemplo.</sub>

## O que ele faz

- **Um chat só** para Twitch, YouTube e Kick, com o ícone da plataforma, as etiquetas MEMBRO, MOD e DONO, e os emotes de cada site.
- **Alertas no meio do chat**: novo membro, sub presenteado, raid, bits, Super Chat, Kicks e doações, cada um com o valor e a mensagem.
- **Fixar mensagem**: um clique na doca e ela aparece grande na live, com animação. **TIRAR** remove.
- **Menções em destaque**: quem marca o canal (`@mano_imp`, `@manoimp` ou o @ de qualquer canal configurado) aparece em vermelho, com uma borda de neon acesa, no chat da live e na doca.
- **Esconder**: tira uma mensagem da live na hora. Mensagens apagadas pelos moderadores também somem.
- **Doações** do Streamlabs, do StreamElements e do LivePix, sem alerta repetido: subs e bits vêm só das plataformas.
- **Audiência ao vivo**: quantas pessoas estão assistindo em cada plataforma e o **total das três**, atualizado a cada 30 s na doca.

## Telas

| Doca de controle | Ações em cada mensagem | Configuração |
|---|---|---|
| ![Doca](docs/prints/doca.png) | ![Botões fixar e esconder](docs/prints/doca-acoes.png) | ![Canais e tokens](docs/prints/doca-config.png) |
| Status das 6 conexões, audiência ao vivo (total e cada plataforma), mensagem fixada e o chat | Passe o mouse: **fixar** na live ou **esconder** | Aba Conexões: canais e tokens, com o caminho de onde pegar cada um |

## Personalize do seu jeito

Na engrenagem da doca, a aba **Aparência** muda o visual da live na hora, com uma prévia ao vivo:

- **8 paletas prontas** (Mano Imp, Roxo, Verde, Azul, Rosa, Ouro, Noturno, Gelo) ou **qualquer cor**: principal, texto sobre ela, balão, texto do balão, etiqueta do nome, texto da etiqueta e o **neon das menções**.
- **Fontes** dos títulos e das mensagens, com a opção de títulos em **MAIÚSCULAS**.
- **Tamanho** do chat e da mensagem fixada, e **cantos arredondados**.
- **Posição** no modo Completo: chat à esquerda ou à direita, fixada em cima ou embaixo. Para posição livre, use duas fontes, uma em "Só o chat" e outra em "Só a mensagem fixada".
- **Nomes**: o nome no topo da doca e o texto da etiqueta das menções (ex.: `@ MARCOU O IMP`).
- **Restaurar aparência padrão** volta ao visual original.

| Aba Aparência | Roxo · chat à esquerda · fixada em cima | Noturno | Verde · cantos arredondados |
|---|---|---|---|
| ![Aba Aparência](docs/prints/doca-aparencia.png) | ![Tema roxo](docs/prints/tema-roxo.png) | ![Tema noturno](docs/prints/tema-noturno.png) | ![Tema verde](docs/prints/tema-verde.png) |

## Contador de audiência na tela

Na doca, aba **Conexões → Links para o OBS**, escolha o formato (**Completo, Só o total, Vertical ou Linha**), veja a prévia ao vivo e clique em **Copiar link do contador**. O botão de copiar ao lado de **AO VIVO AGORA** copia o formato escolhido. No OBS: **Fontes → + → Fonte de Navegador**, cole o link, coloque o tamanho e posicione onde quiser. As cores seguem a aba Aparência, e o número anima quando muda.

| Formato | Link | Tamanho |
|---|---|---|
| Completo: total + cada plataforma | `http://127.0.0.1:8815/contador` | 620×120 |
| Só o total | `http://127.0.0.1:8815/contador?modo=total` | 300×120 |
| Vertical | `http://127.0.0.1:8815/contador?modo=vertical` | 200×300 |
| Linha: faixa fina, tudo lado a lado | `http://127.0.0.1:8815/contador?modo=linha` | 560×56 |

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
| Streamlabs | Socket API (Token de Socket API) | doações |
| StreamElements | Astro (Token JWT) | gorjetas |
| LivePix | API v2 (Client ID e Client Secret), consulta a cada 5 s | doações |

**Onde pegar os tokens:**
- **Streamlabs**: Configurações → Configurações da API → Tokens de API → Token de Socket API.
- **StreamElements**: Minha conta → Canais → Mostrar segredos → Token JWT.
- **LivePix**: dashboard → Configurações → API → Nova Aplicação, com a permissão de ler mensagens.

**Audiência (pessoas assistindo agora):**
- **YouTube**: automático, lido da mesma página da live que o chat usa.
- **Twitch**: app grátis em dev.twitch.tv/console → Register Your Application (OAuth Redirect `http://localhost`) → Client ID e New Secret.
- **Kick**: app grátis em kick.com → Configurações → Developer → Create App → Client ID e Client Secret.

As duas usam as APIs oficiais. O total soma as plataformas que estão ao vivo.

Os tokens ficam em `%APPDATA%\obs-studio\plugin_config\plugin-multichat-manoimp\config.json`.

> A leitura da Kick usa a conexão que o próprio site da Kick usa. Se a Kick mudar isso, a bolinha dela na doca avisa, e basta uma atualização do plugin.

## Atualizações

Toda vez que o OBS abre (e a cada 6 horas), o plugin confere se há uma versão nova nas [Releases](https://github.com/manoimp/plugin-multichat-manoimp-stream/releases). Se houver, o **ícone de atualizar no topo da doca pisca**. Clique nele para ver as novidades e em **Atualizar agora**. O plugin baixa o instalador da Release, confere o SHA-256 publicado pelo GitHub e abre o instalador. O Windows pede permissão, o OBS fecha, o plugin é atualizado e, no final, o instalador oferece abrir o OBS de novo.

**Publicar uma versão nova:** aumente `version` no `buildspec.json`, faça o commit e crie a tag com o mesmo número (`git tag v1.2.0 && git push origin v1.2.0`). O GitHub Actions compila e publica a Release com o instalador.

## Desenvolvimento

```
servidor/          servidor (Node, sem dependências) + doca e overlay em HTML
  server.js        conectores, menções e API local
  public/          doca.html, overlay.html, comum.js e fontes embutidas
src/               plugin em C++ (liga o servidor, cria a doca, registra a fonte e o menu)
instalador/        instalador (Inno Setup)
.github/workflows  compilação no GitHub Actions
```

- **Testar sem o OBS:** rode `servidor/Iniciar Multichat.bat` e abra `http://127.0.0.1:8815/doca`.
- **Só mensagens de exemplo**, para testar o visual sem conectar em nada: `node servidor/server.js --demo`.
- **Compilação:** roda no GitHub Actions, com base no [obs-plugintemplate](https://github.com/obsproject/obs-plugintemplate). Um push na `main` gera o instalador como artefato. Uma tag `v1.2.3` gera a Release.

## Licença

GPL-2.0 (exigência dos plugins do OBS). O instalador inclui o Node.js (licença MIT, `NODE-LICENSE.txt`) e as fontes League Gothic e Poppins (SIL Open Font License).

---

**Impstudio** · _Desenvolvido pelo Impstudio através de codificação de IA._
