# Brazil Cycling Legends

Jogo independente de ciclismo para navegador, com **189 etapas nas 27 unidades federativas do Brasil**. Escolha um percurso no atlas e corra em 3D, ou dispute o campeonato tático de MTB por etapas.

[Primeiros passos](#rodar-no-computador) · [Controles](#controles) · [Android](#jogar-no-android) · [Desenvolvimento](docs/desenvolvimento.md)

![Arte conceitual de um pelotão no litoral potiguar](assets/capa-potiguar.webp)

## Modos de jogo

| Modo | Como funciona | Arquivo de entrada |
| --- | --- | --- |
| **Corrida 3D** | Provas individuais de MTB, Gravel ou Estrada. Escolha equipe, ciclista e pneus e dispute a etapa com cinco adversários controlados pelo jogo. A chegada libera classificação, pódio e replay da corrida. | [Atlas 3D](atlas.html) |
| **Campeonato tático** | Ultramaratona de MTB com categorias Solo e Dupla. Cada evento reúne sete etapas, com quatro setores por etapa. Em cada setor, escolha **Poupar**, **Ritmo** ou **Atacar** e acompanhe a classificação acumulada. A carreira nacional pontua a melhor colocação por UF em cada categoria. Se a partida salva estiver inválida, reinicie a corrida; os recordes válidos de outras partidas são preservados. | [Campeonato tático](index.html) |

A corrida 3D registra o melhor tempo por etapa e modalidade e mantém um histórico de colocações. Preferências, resultados e progresso ficam no navegador e no endereço em que você joga. O replay fica disponível durante a sessão da corrida. O atlas descarta entradas locais inválidas de tempo (não positivo ou não finito), posição (fora dos inteiros de 1 a 6) e etapa/modalidade desconhecida, preservando os resultados válidos. Os nomes e UFs vêm apenas do catálogo. A recuperação não regrava o armazenamento até o próximo resultado salvo.

## Rodar no computador

Para a corrida 3D, use um navegador atual com **WebGL 2**. Para servir os arquivos localmente, basta ter Python 3. O jogo já inclui a biblioteca gráfica e os dados das etapas.

1. Baixe o projeto e entre na pasta.

   ```sh
   git clone https://github.com/juniordev830/Brasil-Tour-Legends.git
   cd Brasil-Tour-Legends
   ```

2. Deixe o servidor rodando em um terminal.

   ```sh
   python3 -m http.server 8080 --bind 127.0.0.1
   ```

   No Windows, use `py -3 -m http.server 8080 --bind 127.0.0.1` ou `python -m http.server 8080 --bind 127.0.0.1`, conforme o comando disponível.

3. Abra o [Atlas 3D](http://localhost:8080/atlas.html). Selecione o estado e a etapa, ajuste a bicicleta na garagem e clique em **Largar em 3D**. Para começar no RN, abra [Dunas de Genipabu](http://localhost:8080/atlas.html?stage=rn-02).
4. Para jogar o modo por turnos, abra o [Campeonato tático](http://localhost:8080/index.html). Ele também pode ser aberto diretamente pelo arquivo `index.html`.

O [guia de desenvolvimento](docs/desenvolvimento.md#rodar-no-github-codespaces) explica como abrir o jogo pelo GitHub Codespaces.

## Controles

| Ação | Teclado | Toque |
| --- | --- | --- |
| Pedalar | Segure `W` ou `↑` | Segure **↑** |
| Frear | `S` ou `↓` | **↓** |
| Virar | `A` e `D` ou `←` e `→` | **←** e **→** |
| Sprint | `Shift` | **⚡** |
| Beber e se alimentar | `F` e `G` | **Água** e **Alimento** |
| Trocar a câmera | `C` ou menu de câmeras | Menu **Câmera** |
| Pausar e retomar | `Esc` (inclusive com foco em um botão da corrida) ou botão de pausa | **Pausar** e **Continuar** |

Na tela de toque, o botão fica claro e ganha um contorno interno enquanto o comando está ativo, sem mudar de posição. Com um teclado conectado, mantenha Espaço ou Enter pressionado sobre um botão de toque em foco para ativá-lo; soltar a tecla ou mudar o foco libera o comando do teclado independentemente do toque. Os atalhos da corrida (W, setas, C, F e G, entre outros) continuam disponíveis quando um botão está em foco, sem interceptar as teclas dos seletores ou combinações com Ctrl, Alt e Meta.

No celular deitado com pouca altura, o painel mostra velocidade, posição, distância, tempo, energia e hidratação para deixar mais pista visível.

Em telas estreitas, o seletor de câmera fica ao lado dos indicadores, sem cobrir o painel de corrida. Em telas de até 420 px, a lista usa nomes curtos, como **3ª pessoa** e **Cinema**, e mantém a câmera escolhida ao redimensionar.

Os pórticos de largada, apoio e chegada seguem o idioma escolhido ao iniciar a corrida.

Em Genipabu, a areia compactada da pista tem bordas mais escuras que as dunas ao redor, também no modo Leve.

Ao perder o foco da janela, trocar de aba ou colocar o jogo em segundo plano, a corrida 3D em andamento pausa e solta os comandos pressionados. Ao voltar, toque em **Continuar** para retomar do mesmo ponto; o tempo em segundo plano não entra na corrida. Se estiver assistindo ao replay, a interrupção encerra a reprodução e devolve os resultados já salvos; selecione **Assistir ao replay** para assistir novamente.

O botão **Voltar ao atlas** e os links do cabeçalho pedem confirmação antes de abandonar uma corrida iniciada que ainda não exibiu os resultados. Ao cancelar, a corrida ativa permanece pausada para evitar comandos ou passagem de tempo involuntários; toque em **Continuar**. A proteção é da navegação interna, não cobre fechar a aba ou o aplicativo.

No catálogo, cada estado mostra quantas etapas têm resultado na carreira 3D e identifica as etapas concluídas pelo texto **Etapa concluída**. O indicador é atualizado assim que o resultado da corrida é registrado na memória do jogo; se a gravação local falhar, permanece o aviso de recuperação. Um recorde por bicicleta sem resultado de carreira não conta como conclusão.

Ao concluir a prova, o título de resultados recebe foco e é trazido à área visível, inclusive em celulares estreitos; não é necessário procurar o pódio abaixo da pista.

O painel da prova mostra velocidade, posição, inclinação, clima, energia e hidratação. Subidas, chuva, vácuo e desgaste afetam a pilotagem ou o esforço. Há sete câmeras, incluindo primeira pessoa, terceira pessoa e drone.

## Jogar no Android

1. Abra o `atlas.html` de uma cópia hospedada por **HTTPS** no Chrome do celular.
2. Use os controles na tela. O jogo começa com a qualidade **Baixo** em celulares e oferece também **Médio**, **Alto** e **Ultra**.
3. Para instalar como app web, use a opção de instalação no menu do Chrome. Primeiro acesse com internet e carregue as etapas que pretende revisitar offline. [Guia do Chrome para Android](https://support.google.com/chrome/answer/9658361?hl=pt-BR&co=GENIE.Platform%3DAndroid).

Esta versão é um app web instalável (PWA). O repositório também contém uma receita de APK debug local para testes (veja abaixo), mas não oferece versão na Google Play. O teste móvel foi emulado, não em aparelho físico.

A configuração de qualidade altera resolução, distância de desenho, densidade dos cenários e sombras. A validação em perfil de Android emulado está registrada no [relatório de desempenho](docs/validacao.md).

## Atlas e percursos

O mapa cobre os **26 estados e o Distrito Federal**, com **sete etapas por UF**. O atlas mostra limites estaduais, imagem de satélite e perfis de elevação. As sete etapas do Rio Grande do Norte incluem traçados de referência, entre eles Atlântico e Falésias, Dunas de Genipabu e Sol do Seridó. As corridas usam pistas adaptadas e mais curtas que os corredores de referência. [Origem dos dados, método e licenças](docs/geografia.md).

No painel do mapa, o progresso nacional mostra etapas concluídas sobre o total do calendário; o seletor de UF exibe a contagem por estado antes do nome, inclusive em tela estreita. A contagem usa somente carreira 3D validada, atualiza após cada chegada e preserva a seleção, sem gravações extras.

No catálogo, **Primeira etapa pendente** seleciona a primeira etapa ainda não concluída da UF atual, na ordem do calendário, mantendo o foco no botão da etapa escolhida. Fica indisponível quando todas as etapas da UF estão completas ou durante o carregamento da corrida. Não inicia a corrida nem altera recordes; marcas de tempo isoladas por bicicleta não contam como conclusão de carreira.

A interface do atlas está disponível em português, inglês e espanhol. Nomes de etapas e descrições culturais permanecem em português.

## Arquitetura em um mapa

Mapa de componentes no estilo GitDiagram, renderizado nativamente pelo GitHub.

```mermaid
%%{init: {"theme":"base","themeVariables":{"primaryTextColor":"#17243b","lineColor":"#8a72aa","edgeLabelBackground":"#f4f0fa","tertiaryTextColor":"#17243b"},"flowchart":{"curve":"basis","nodeSpacing":18,"rankSpacing":30,"wrappingWidth":150}}}%%
flowchart TD
    subgraph T["CAMPEONATO TÁTICO"]
        Home("<b>Página do campeonato</b><br/>index.html")
        Copa("<b>Interface tática</b><br/>Seleção com foco preservado · copa.js")
        MTB("<b>Regras e eventos MTB</b><br/>mtb.js")
        Home -->|"carrega"| Copa
        Copa -->|"executa as táticas"| MTB
    end
    subgraph A["ATLAS E PERCURSOS"]
        Page("<b>Página do atlas 3D</b><br/>atlas.html")
        Atlas("<b>Interface do atlas</b><br/>src/atlas.mjs")
        Routes("<b>Catálogo e perfis</b><br/>data/")
        Page -->|"carrega"| Atlas
        Atlas -->|"lê etapas e perfis; seleciona primeira pendente; conta progresso nacional"| Routes
    end
    subgraph E["MOTOR DA CORRIDA 3D"]
        Physics("<b>Simulação da corrida</b><br/>src/physics.mjs")
        Course("<b>Geometria da pista</b><br/>src/course.mjs")
        Render("<b>Renderização WebGL 2</b><br/>src/renderer.mjs")
        Physics -->|"usa a pista"| Course
        Render -->|"consulta geometria"| Course
    end
    subgraph L["PROTÓTIPO HISTÓRICO (WEB ONLINE)"]
        Legacy("Estrada por turnos<br/>legacy-tour.html")
        LegacyGame("Tática e regras<br/>game.js / rules.js")
        LegacyScene("Motor WebGL 2 opcional<br/>scene.js")
        Legacy -->|"abre"| LegacyGame
        LegacyGame -->|"atualiza cenário"| LegacyScene
    end
    subgraph B["PLATAFORMA DO NAVEGADOR"]
        Store("<b>Progresso e preferências</b><br/>localStorage")
        Worker("<b>Cache para uso offline</b><br/>sw.js")
    end
    Home -->|"abre atlas"| Page
    Atlas -->|"avança ou pausa corrida; atalhos com botão em foco; confirma saída"| Physics
    Atlas -->|"atualiza progresso do trecho e resultado final"| Page
    Atlas -->|"desenha corrida"| Render
    Atlas -->|"valida, salva e reabre gravações pendentes<br/>src/atlas-progress.mjs"| Store
    Copa -->|"salva campeonato"| Store
    LegacyGame -->|"salva partida histórica"| Store
    Atlas -.->|"registra se disponível"| Worker
    classDef blue fill:#f0f4ff,stroke:#5975a2,color:#17243b
    classDef green fill:#effbf4,stroke:#537b66,color:#17243b
    classDef peach fill:#fff6eb,stroke:#95664c,color:#17243b
    classDef rose fill:#fff1f7,stroke:#975d80,color:#17243b
    class Page,Atlas,Routes blue
    class Home,Copa,MTB green
    class Physics,Course,Render peach
    class Store,Worker rose
    class Legacy,LegacyGame,LegacyScene peach
    style A fill:#dce7fa,stroke:#5975a2,color:#17243b,rx:12px,ry:12px
    style T fill:#dceee5,stroke:#537b66,color:#17243b,rx:12px,ry:12px
    style E fill:#f5e6d9,stroke:#95664c,color:#17243b,rx:12px,ry:12px
    style L fill:#fff6eb,stroke:#95664c,color:#17243b,rx:12px,ry:12px
    style B fill:#f4dfeb,stroke:#975d80,color:#17243b,rx:12px,ry:12px
```

O [atlas](atlas.html) cria a pista a partir dos [dados das etapas](data/) e
atualiza o [renderizador](src/renderer.mjs) com o estado da
[simulação](src/physics.mjs). O [modo tático](copa.html) é independente.
Recordes ficam no navegador; o [service worker](sw.js) guarda arquivos e
etapas já visitadas para uso offline. O cache versionado atualiza os arquivos estáticos sem descartar etapas válidas já guardadas.

O [protótipo histórico de estrada](legacy-tour.html) é uma experiência separada, disponível pelo navegador com os arquivos do repositório servidos online; não integra o APK nem o cache offline da PWA. A cena opcional WebGL 2 libera a interface tática se o renderizador falhar. A retomada de uma partida histórica verifica a consistência do arquivo salvo e preserva o valor anterior até o jogador escolher iniciar uma nova partida.

**Arquivos por área:** [Atlas e percursos](src/atlas.mjs) · [Campeonato tático](copa.js) ·
[Motor 3D](src/course.mjs) · [Plataforma offline](sw.js).

## Para desenvolver

O projeto usa HTML, CSS e JavaScript, com Three.js e WebGL 2 na corrida 3D. O modo tático roda em JavaScript separado. A aplicação pode ser servida por hospedagem estática.

```sh
node --test
```

- [Desenvolvimento](docs/desenvolvimento.md) · Mapa dos arquivos, testes de navegador, PWA e contribuição.
- [Protótipo Ruby](docs/desenvolvimento.md#protótipo-ruby) · Simulador experimental, separado das corridas no navegador.
- [Arquitetura](docs/arquitetura.md) · Motor gráfico, execução e limites da versão.
- [Validação](docs/validacao.md) · Cenários testados e medições publicadas.

O código usa a [licença MIT](LICENSE). Cartografia, elevação e fotografias têm [créditos e licenças próprios](docs/geografia.md#fontes-e-licenças).

O atlas 3D exibe um aviso se uma gravação local de configurações, recordes ou carreira falhar. O botão de nova tentativa grava apenas as chaves pendentes; o aviso permanece enquanto alguma gravação não for confirmada. Não recarregue a página enquanto houver dados pendentes. O armazenamento depende da disponibilidade do navegador e não sincroniza abas ou dispositivos. `node tests/atlas-storage-browser.mjs` verifica o aviso, a continuidade da partida e a recuperação no perfil Pixel 7 emulado (renderizador substituído).

O painel de distância da corrida mostra uma barra de progresso de 0 a 100% baseada no trecho simulado (não na distância integral da rota real). A barra pausa com a corrida e possui rótulo acessível em português, inglês e espanhol. O módulo de progresso é importado diretamente pelo painel; os testes Node conferem esse vínculo e a versão compartilhada entre a hidratação da geografia e o cache offline.

O teste `node tests/atlas-focus-browser.mjs` verifica a pausa por perda de foco e a liberação de um toque em andamento, os atalhos de corrida com foco em botão sem interferir nos seletores ou atalhos do navegador, e a pausa/retomada via Esc, no perfil Pixel 7 emulado, substituindo apenas o renderizador para executar sem WebGL; a retomada exige **Continuar**. Durante uma corrida em andamento, os links de navegação do cabeçalho e de dados/créditos do rodapé pedem confirmação antes de abandonar a partida; cancelar preserva a corrida pausada.

Para verificar a recuperação de recordes 3D com entradas locais sintéticas, execute `node tests/atlas-progress-browser.mjs` com Playwright instalado. O teste usa Chromium com perfil Pixel 7 emulado, verifica o progresso por estado em português, inglês e espanhol e completa uma etapa usando relógio de simulação acelerado e renderizador substituído. Não comprova WebGL, desempenho gráfico ou dispositivo Android físico.

Para validar a recuperação do progresso tático em um navegador local, execute `node tests/copa-save-browser.mjs` com Playwright instalado (opcionalmente `BCL_PLAYWRIGHT` e `BCL_CHROMIUM` apontando para instalações locais). O cenário usa dados fictícios isolados e não exige WebGL. Também verifica que a seleção de um evento pelo teclado mantém o foco no botão selecionado e que Tab prossegue para o próximo evento.

No modo tático, **Abandonar partida** permite recomeçar o mesmo evento após confirmação, sem apagar os melhores resultados do campeonato. Cancelar mantém a corrida atual. Em caso de falha ao ler ou gravar o armazenamento, o campeonato exibe um aviso; a partida continua na sessão atual, mas o progresso pode não sobreviver a fechar ou recarregar a página.

## Aplicativo Android (compilação de teste)

O diretório [`android/`](android) empacota os mesmos arquivos do jogo em um APK local, sem depender de hospedagem ou de conexão. O ponto de entrada é o atlas 3D; o modo tático continua disponível pelo próprio jogo. Esta implementação usa WebViewAssetLoader e uma origem HTTPS reservada para assets locais; não usa `file://`, não declara permissões de rede/localização e não abre destinos externos no aplicativo. O armazenamento de progresso Android é local e as regras do manifesto excluem backup automático e transferência entre aparelhos; a efetividade em fabricantes distintos ainda requer testes físicos. O navegador/PWA mantém a instalação e o cache próprios. Veja [compilação, segurança e validação Android](docs/android.md).

**Não publicado na Play Store.** O CI verifica a assinatura debug gerada pelo build; não assina para distribuição. O build de depuração não é uma versão comercial; compatibilidade com dispositivos físicos, desempenho real, assinatura de distribuição, direitos de imagens e requisitos atuais de publicação ainda precisam ser avaliados.
