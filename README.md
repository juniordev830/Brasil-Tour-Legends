# Brazil Cycling Legends

Simulador brasileiro independente de ciclismo, com foco inicial em ultramaratonas MTB. Projetado para evoluir para um público mundial, sem vínculo com competições ou federações oficiais.

## Jogar

Abra `index.html` em um navegador moderno. Não há instalação, dependências ou servidor obrigatório. O modo principal inclui 26 estados + Distrito Federal, 27 eventos, 189 etapas, categorias solo e dupla, energia, desgaste, classificação acumulada, pódio da etapa e carreira nacional por pontos. O progresso é salvo no navegador, inclusive antes do primeiro setor. O link antigo `copa.html` redireciona ao novo menu.

Os locais são referências geográficas; percursos, altimetria, distâncias, atletas e pontuação são fictícios. O gráfico apresenta ganho de elevação por etapa, não perfil GPS real.

## Roadmap

- Fase 1 (atual): MTB maratona, interface responsiva 2D, calendário e carreira local.
- Fase 2: estrada, gravel e XCO com regras específicas; idiomas PT-BR/EN/ES; equipes e atributos de atletas.
- Fase 3: cenários brasileiros detalhados e animações; avaliação de motor 3D e licenciamento de dados geográficos.
- Fase 4: multijogador online, versões PC e mobile.

As fases 2–4 são propostas, não recursos implementados. O protótipo não depende de Unreal Engine.

## Testes

```sh
node mtb.test.js
node race-depth.test.js
node brazil.test.js
node rules.test.js
node game.test.js
```

## Legado

O protótipo Francis Tour Legends está preservado em `legacy-tour.html`, `game.js` e `rules.js`, fora do menu principal. Seus dados salvos permanecem separados. A versão brasileira preserva a chave anterior do modo MTB para compatibilidade. O jogo de estrada é um protótipo simplificado, não uma representação oficial do Tour de France.

Licença MIT; veja LICENSE.

## Estratégia de corrida

Escolha o atleta completo, escalador ou de resistência antes da prova. Cada setor tem terreno e clima simulados, determinísticos por UF, etapa e setor. Chuva reduz a velocidade, calor aumenta o custo energético e subidas favorecem escaladores. Os cinco rivais têm perfis, energia e táticas próprios, independentes da ação do jogador. Poupar energia pode ser mais eficiente que atacar o tempo todo. O HUD mostra clima, terreno e tempo acumulado. Os valores são parâmetros de jogo, não previsão meteorológica ou dados fisiológicos reais. O formato de salvamento por ações foi mantido; corridas gravadas com a versão anterior são reprocessadas com as novas regras, mas os melhores resultados de carreira já registrados são mantidos.
