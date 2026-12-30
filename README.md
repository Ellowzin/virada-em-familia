# Virada em Família 🎆

Jogo de Ano Novo para jogar em família, direto no navegador e de graça. A TV ou o computador mostra o QR Code, e cada celular vira um controle.

## Como jogar

1. Abra o site na TV ou no computador e escolha **Abrir na TV ou no computador**.
2. Cada pessoa lê o QR Code com a câmera, escreve o nome e entra.
3. Escolha **Cada um por si** ou **Em equipes**, a duração e os jogos. Toque em **Começar**.

Sem TV? Escolha **Jogar só com celulares**: um celular comanda e joga junto. Também dá para **Jogar sozinho**.

## Os jogos

Quiz da Virada, Estoura a Champanhe, Que emoji é esse?, Relógio da Virada, Verdade ou Mentira, A Cara de Quem?, Desenhe e Adivinhe, Mímica, Cantarola, Duelo, Retrospectiva 2026, Quem é na foto? e Perguntas da Família (criadas por vocês). A partida rápida sorteia 5 jogos, a normal sorteia 8 e a longa joga todos.

Na Mímica e no Cantarola, dá para responder em voz alta (quem está na vez toca no nome de quem acertou) ou escrever no celular (a resposta certa conta sozinha). O jogo não usa o microfone.

No Desenhe e Adivinhe e no Cantarola, quem está na vez pode pular o desenho ou a música até 3 vezes, ou passar a vez para outra pessoa sorteada (do mesmo time, nas partidas em equipe). Na Mímica, dá para pular palavras sem limite e também passar a vez.

**Quem é na foto?** entra quando há 3 pessoas na sala e 2 fotos antigas enviadas pelo celular.

Nos times, conta a média de pontos das pessoas, então times de tamanhos diferentes disputam de igual para igual. O **Ranking da festa** soma todas as partidas e fica guardado no aparelho que comanda o jogo.

Quem marcar **Sou criança** recebe perguntas mais fáceis no próprio celular. Quem comanda o jogo também pode marcar, tocando no nome da pessoa na sala. Durante o jogo, todos podem mandar reações para a tela. A cada dois jogos, a **roleta de desafios** sorteia alguém, que escolhe no celular entre dançar, outra prenda ou um shot (com ou sem álcool). O shot pode ser desligado na sala e nunca aparece para quem marcou "Sou criança". Três acertos seguidos dão bônus, e o último jogo vale o dobro. No final, saem os prêmios da noite e uma imagem para compartilhar.

O **Mural da festa** mostra na TV as fotos enviadas pelos celulares e abre sozinho 35 segundos depois do fim de cada partida, com contagem na tela, e também quando a sala fica parada. Perto da meia-noite ele espera a virada passar. O texto do convite para mandar fotos é a constante `CONVITE`, em `js/app.js`. As fotos ficam só no aparelho principal, por até uma semana.

Na **Cápsula do tempo**, cada pessoa escreve até 10 lembranças do ano que passou, cada uma com o nome ou anônima. As lembranças ficam guardadas só no aparelho que comanda o jogo e aparecem na tela depois da meia-noite.

No último minuto do ano, o jogo trava e todos os aparelhos mostram a contagem. Os celulares mandam reações para a tela. Depois da meia-noite, quem comanda abre a cápsula do tempo e as fotos, e cada pessoa escolhe entre voltar à partida ou sair.

Para testar antes da hora, abra o site com `?virada=180` no fim do endereço, só no aparelho principal: a virada acontece em 180 segundos, e quem entra pelo QR Code recebe a mesma contagem. O teste perde o efeito 30 minutos depois.

## Como funciona

É um site estático, sem etapa de build. As regras rodam no aparelho principal (`js/engine.js`), e os aparelhos conversam por servidores MQTT públicos e gratuitos (`js/net.js`), usados ao mesmo tempo para um cobrir a queda do outro. As mensagens vão criptografadas com uma chave gerada a partir do código da sala, inclusive as fotos de perfil. A foto é recortada e reduzida no próprio celular e fica só na memória do aparelho principal: ela não vai para o repositório nem para o ranking salvo. As perguntas ficam em `js/content.js`, e as músicas e os sons são gerados pelo navegador em `js/audio.js`. Os desenhos são próprios, feitos em SVG em `js/arte.js`, e o cenário de chácara fica no `index.html`. O céu muda com a hora do aparelho.

## Créditos

[MQTT.js](https://github.com/mqttjs/MQTT.js) (MIT, convertido com esbuild para navegadores mais antigos), [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) (MIT) e as fontes Londrina Solid e Signika (SIL Open Font License).
