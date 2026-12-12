# Mano Imp Multichat · plugin do OBS Studio

Chat da **Twitch**, do **YouTube** e da **Kick**, com as doações do **Streamlabs**, do **StreamElements** e do **LivePix**, tudo num lugar só dentro do OBS. O plugin mostra alertas no chat, lê as mensagens em voz alta e fixa uma mensagem em destaque na live.

> _Desenvolvido pelo Impstudio através de codificação de IA._

## Instalar

1. Baixe o `Mano-Imp-Multichat-<versão>-Instalador.exe` em [Releases](https://github.com/manoimp/plugin-multichat-manoimp-stream/releases).
2. Feche o OBS e rode o instalador.
3. Abra o OBS:
   - **Docas → Mano Imp Chat**: o painel de controle.
   - **Fontes → + → Mano Imp Chat (overlay)**: o que aparece na live. Nas propriedades você escolhe entre completo, só o chat ou só a mensagem fixada.
   - **Ferramentas → Mano Imp Multichat**: recarregar, abrir no navegador, pasta de configuração e sobre.

O servidor do multichat liga sozinho com o OBS e desliga quando o OBS fecha.

Requisitos: Windows 10/11 64 bits e OBS Studio 30 ou mais novo (testado no 33).

## Na doca

- Passe o mouse numa mensagem para ver os botões **fixar** na live, **ler** em voz alta e **esconder** da live.
- **TIRAR** remove a mensagem fixada.
- **Ler todas** e **Ler alertas** ligam a voz automática, com as vozes do Windows em PT-BR.
- A engrenagem guarda os canais e os tokens das doações.

## Plataformas

| Plataforma | Como lê | O que chega |
|---|---|---|
| Twitch | chat IRC, sem login | mensagens, emotes, subs, gifts, bits, raids, apagadas |
| YouTube | chat da página da live, sem cota de API | mensagens, emojis, Super Chat, Super Sticker, membros, presentes |
| Kick | chat do site (não oficial), sem login | mensagens, emotes, subs, gifts, Kicks, raids, apagadas |
| Streamlabs | Socket API (Token de Socket API) | doações |
| StreamElements | Astro (Token JWT) | gorjetas |
| LivePix | API v2 (Client ID e Client Secret), consulta a cada 5 s | doações |

Os tokens ficam só no seu PC, em `%APPDATA%\obs-studio\plugin_config\plugin-multichat-manoimp\config.json`. Eles nunca vão para o overlay.

## Desenvolvimento

- `servidor/`: o servidor (Node, sem dependências) com a doca e o overlay em HTML. Para testar sem o OBS, rode `servidor/Iniciar Multichat.bat` e abra `http://127.0.0.1:8815/doca`.
- `src/plugin-main.cpp`: o plugin em C++. Ele liga o servidor, cria a doca, registra a fonte e o menu.
- `instalador/instalador.iss`: o instalador (Inno Setup).
- A compilação roda no GitHub Actions (`.github/workflows/build.yml`), com base no [obs-plugintemplate](https://github.com/obsproject/obs-plugintemplate). Um push na `main` gera o instalador como artefato. Uma tag `v1.2.3` gera a Release.

## Licença

GPL-2.0 (exigência dos plugins do OBS). O instalador inclui o Node.js, que tem a licença MIT dele (`NODE-LICENSE.txt`).

---

**Impstudio** · _Desenvolvido pelo Impstudio através de codificação de IA._
