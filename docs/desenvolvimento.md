# Desenvolvimento

A biblioteca gráfica vendorizada em `vendor/` corresponde aos arquivos de build do npm `three@0.183.2` (revisão 183), sob a [licença MIT](../vendor/Three-LICENSE.txt). O jogo não depende de instalação npm para rodar.

O projeto tem duas entradas principais. [atlas.html](../atlas.html) abre o atlas e a corrida 3D. [index.html](../index.html) abre o campeonato tático. Use o [passo a passo do README](../README.md#rodar-no-computador) para iniciar o servidor local.

## Rodar no GitHub Codespaces

Abra o repositório em um Codespace e rode o comando abaixo no terminal, a partir da raiz do projeto.

```sh
python3 -m http.server 8080 --bind 0.0.0.0
```

Na aba **Portas**, abra no navegador o endereço encaminhado da porta **8080** e acrescente `/atlas.html` ao caminho. A rota `/index.html` abre o campeonato tático. Use a porta privada para testar na sua conta. [Encaminhamento de portas no Codespaces](https://docs.github.com/pt/codespaces/developing-in-a-codespace/forwarding-ports-in-your-codespace).

## Onde fazer cada alteração

| Área | Arquivos | Responsabilidade |
| --- | --- | --- |
| Interface do atlas | [atlas.html](../atlas.html), [atlas.css](../atlas.css), [src/atlas.mjs](../src/atlas.mjs), [src/strings.mjs](../src/strings.mjs) | Mapa, seleção (inclusive primeira pendente) e progresso de etapas por estado, controles, telemetria, resultados, replay e tradução da interface |
| Pista e simulação | [src/course.mjs](../src/course.mjs), [src/physics.mjs](../src/physics.mjs) | Perfil da pista jogável, inclinação, regras da corrida, estado dos atletas e classificação |
| Cena 3D | [src/renderer.mjs](../src/renderer.mjs), [src/scenery.mjs](../src/scenery.mjs), [src/models.mjs](../src/models.mjs) | Câmeras, iluminação, cenário e modelos de ciclistas e bicicletas |
| Campeonato tático | [index.html](../index.html), [copa.js](../copa.js), [mtb.js](../mtb.js) | Tela do campeonato, decisões por setor, categorias, eventos e carreira nacional |
| Dados geográficos | [data/](../data/) e [tools/](../tools/) | Catálogo, limites, relevo e scripts de importação. O [guia geográfico](geografia.md) explica as fontes e como reproduzir os dados. |
| PWA | [manifest.webmanifest](../manifest.webmanifest) e [sw.js](../sw.js) | Identidade do app, instalação e cache para reabrir etapas offline |
| Protótipo de estrada | [legacy-tour.html](../legacy-tour.html), [game.js](../game.js), [rules.js](../rules.js) | Versão histórica. O endereço [copa.html](../copa.html) redireciona para o campeonato tático. |

O atlas carrega o relevo ao selecionar uma etapa e inicializa o renderizador na largada. O módulo de física avança a prova em passos fixos de 1/60 s, e o renderizador usa esse estado para desenhar a cena. Isso permite testar a corrida com Node.js sem abrir o navegador. [Decisões de arquitetura](arquitetura.md).

### Abrir uma etapa por URL

| Caminho | Resultado |
| --- | --- |
| `/atlas.html?uf=RN` | Seleciona o Rio Grande do Norte e sua primeira etapa |
| `/atlas.html?stage=rn-02` | Seleciona Dunas de Genipabu |
| `/atlas.html?stage=rn-06` | Seleciona Sol do Seridó |

## Testar

Use Node.js para os testes automatizados. A execução de referência usou Node.js 24.

```sh
node --test
```

A suíte Node inclui uma verificação local da instalação da PWA:
escopo em subpasta, página inicial, dimensões reais dos ícones PNG e arquivos
pré-carregados para uso offline. Rode só esse grupo com
`node --test pwa-install.test.mjs`. Ele não gera um pacote Android, não
valida a Play Store e não substitui teste em aparelho físico.

Para testar a interface em Chromium, instale o Playwright na cópia local e rode o teste de navegador. Esse teste abre um servidor temporário sozinho e serve o jogo só em uma subpasta, para detectar caminhos que dependam da raiz do domínio.

```sh
npm install --no-save --no-package-lock playwright
npx playwright install chromium
node tests/browser-smoke.mjs
```

No mesmo ambiente, execute `node tests/atlas-focus-browser.mjs` para verificar pausa por perda de foco, relógio estável, liberação de toque, atalhos da corrida com foco em botão e preservação de teclas nativas dos seletores e atalhos modificados, acionamento dos controles de toque em foco com Espaço/Enter, liberação independente das teclas e mudança de foco, e cancelamento/confirmação do abandono da corrida com renderizador substituído (lógica real, sem WebGL). Execute `node tests/atlas-storage-browser.mjs` para simular falha de armazenamento do atlas, reintentar e recarregar a configuração; `node --test atlas-progress.test.mjs` cobre a retenção independente dos recordes e da carreira pendentes. Execute `node tests/atlas-progress-browser.mjs` para conferir o indicador de progresso por estado, as etiquetas de conclusão, os três idiomas, a largura de 320 px e a atualização após uma corrida fictícia e o retorno aos resultados quando o replay sofre interrupção, com relógio acelerado e renderizador substituído. Execute `node tests/copa-save-browser.mjs` para verificar a recuperação de partidas antigas, o cancelamento e confirmação de abandono, a preservação de recordes válidos e o aviso de falha de gravação. Para completar uma corrida 3D em Genipabu e conferir o replay e os recordes, use `BCL_REPLAY=1 node tests/browser-smoke.mjs` (pode levar alguns minutos com renderização por software).

O teste percorre o atlas, inicia provas em qualidades diferentes, verifica comandos de toque em um perfil Android emulado, confirma que soltar um dedo não interrompe a pedalada enquanto outro mantém o botão pressionado e reabre uma etapa offline. O teste também confere os nomes acessíveis dos comandos em português, inglês e espanhol. Em Genipabu, verifica se os comandos de toque ficam separados e cabem numa tela de 320 px. O script aceita as opções abaixo para reproduzir um ambiente ou salvar evidências. [Medições e cenários de validação](validacao.md).

| Variável | Uso |
| --- | --- |
| `BCL_CHROMIUM` | Caminho para um executável Chromium já instalado |
| `BCL_PLAYWRIGHT` | Especificador de importação para uma instalação alternativa do Playwright |
| `BCL_EVIDENCE` | Pasta de destino das capturas e do arquivo de medições |
| `BCL_REPLAY` | Completa a prova em Genipabu para testar classificação, recordes e replay |
| `BCL_VIDEO` | Ativa a captura de quadros do teste quando `BCL_EVIDENCE` está configurada |

## Protótipo Ruby

`tools/ruby/cyclist.rb` experimenta gasto de energia, aceleração e recuperação.
Não é usado pelo motor das corridas, pela PWA ou pelo modo tático; não é
necessário instalar Ruby para jogar. Na raiz do projeto, com Ruby 3.3 e
Minitest disponíveis, rode:

```sh
ruby tools/ruby/cyclist.rb
ruby tools/ruby/cyclist_test.rb
```

O primeiro comando imprime a energia e a velocidade do ciclista fictício;
o segundo verifica o comportamento do protótipo separadamente.

## Publicar e depurar

Para publicar, sirva o conteúdo da raiz em uma hospedagem estática. Preserve os caminhos relativos e o tipo MIME de JavaScript para arquivos `.mjs`. A instalação e o cache da PWA precisam de HTTPS na hospedagem ou de `localhost` no desenvolvimento.

| Sintoma | O que verificar |
| --- | --- |
| Abriu o campeonato em vez da corrida 3D | Acrescente `/atlas.html` ao endereço |
| Atlas não carrega ao abrir o arquivo pelo explorador | Inicie o servidor e use `http://localhost:8080/atlas.html` |
| O botão de largada avisa que a corrida 3D está indisponível | Confira se o navegador aceita WebGL 2 e se a aceleração de hardware está disponível |
| Offline, uma etapa não aparece | Volte a ficar online, abra a etapa no mesmo endereço e aguarde o carregamento |
| As teclas não respondem depois de mexer em um menu | Clique na área da corrida para devolver o foco aos controles |
| Uma atualização publicada ainda mostra arquivos antigos | Verifique no navegador qual service worker está ativo e se a versão nova já assumiu o controle da página |

Ao adicionar módulos essenciais para rodar offline, revise a lista de arquivos do cache em `sw.js`. Ao alterar a versão do cache, confira também a chave usada pelo atlas para guardar a primeira etapa visitada.

## Próximo passo para Android

O aplicativo de teste Android utiliza WebViewAssetLoader, sem exigir hospedagem.
Compile a partir do diretório `android/` conforme o [guia Android](android.md).
A PWA no navegador permanece uma opção independente. Uma Trusted Web Activity
seria outra arquitetura, mas não é a implementada nesta versão.

Antes de enviar à loja, revalide o
[nível de API exigido pelo Google Play](https://developer.android.com/google/play/requirements/target-sdk)
e as [regras de teste da conta](https://support.google.com/googleplay/android-developer/answer/9845334?hl=pt-BR).
Teste a instalação em aparelho físico, uma corrida com toque, a suspensão e
retomada e o acesso offline depois do primeiro carregamento.
O APK debug é compilável para testes, sem distribuição comercial ou origem de
distribuição confirmada. Os testes de navegador não substituem um
[teste do pacote Android](https://developer.android.com/guide/app-bundle/test).

## Contribuir

1. Crie uma branch a partir da `main` atualizada.
2. Reproduza o problema ou confira a etapa antes de editar. Para mudanças de catálogo e relevo, registre as fontes junto aos dados.
3. Rode os testes Node.js e, se houver mudança de interface, controles ou cache, rode o teste de Chromium.
4. Abra um pull request com o que mudou e como foi testado. Para mudanças visuais, inclua uma captura do jogo e indique a etapa, a câmera e a qualidade gráfica.

### Protótipo de estrada

Em `legacy-tour.html`, o perfil acompanha o setor atual e o mapa pode ser ampliado.
A câmera traseira de `scene.js` mostra quem segue o jogador em uma cena WebGL 2.
Os nomes são fictícios e as posições visuais são ilustrativas. O jogo continua
pelo painel tático quando o navegador não oferece WebGL 2. O cálculo das camisas
permanece em `rules.js`. A perda de contexto 3D interrompe os frames e oculta
a câmera indisponível, sem bloquear as decisões táticas. Para restaurar o
cenário, recarregue a página. Partidas com checkpoints inconsistentes exibem um
aviso e conservam o armazenamento original até o jogador iniciar explicitamente
um novo Tour; partidas antigas válidas sem a escolha de esforço continuam
carregando. O atlas e o campeonato nacional são independentes: o protótipo
histórico não integra o APK nem o cache da PWA.

O cache da PWA v46 atualiza os arquivos estáticos e migra as etapas válidas já
carregadas de caches anteriores; dados de geografia da primeira etapa
pré-carregada continuam usando os arquivos da nova versão.
O teste opcional `node tests/legacy-offline-browser.mjs` usa o mesmo ambiente
Playwright/Chromium dos outros testes locais: toca os comandos em 375 e 390 px
com WebGL 2 indisponível, recupera uma partida fictícia inválida sem descartar
o valor salvo e reabre o atlas offline após ativar o novo worker.
`node --test` verifica também o ciclo de frames após a perda de contexto; o
smoke do navegador no CI exige WebGL 2 e simula a notificação de perda.

O teste de progresso do atlas verifica o total nacional, a seleção da UF com contagens, a atualização após concluir uma etapa e os rótulos em PT-BR, EN e ES. Os totais vêm do catálogo e da carreira validada, não dos recordes isolados por bicicleta. A atualização das opções não recria o seletor nem muda o estado selecionado.
