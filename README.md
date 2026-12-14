# Brazil Cycling Legends

Simulador brasileiro independente de ciclismo, com foco inicial em ultramaratonas MTB. Projetado para evoluir para um público mundial, sem vínculo com competições ou federações oficiais.

## Jogar

Abra `index.html` em um navegador moderno. Não há instalação, dependências ou servidor obrigatório. O modo principal inclui 26 estados + Distrito Federal, 27 eventos, uma rota conceitual de 200 km em sete trechos para cada UF, categorias solo e dupla, energia, desgaste, classificação acumulada, pódio e histórico de resultados por etapa. Cada roteiro combina referências naturais e culturais locais; as distâncias são de jogo e os trajetos não são trilhas GPS verificadas. A carreira começa no RN; vencer uma etapa libera o próximo estado do calendário. Cada competição começa com uma viagem simulada do aeroporto regional até a largada. A loja oferece bicicletas e suplementos fictícios, comprados com créditos conquistados no jogo, sem transações ou recomendações de saúde reais. O progresso, a viagem e o equipamento são salvos no navegador. O link antigo `copa.html` redireciona ao novo menu.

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
node career.test.js
node brazil.test.js
node rules.test.js
node game.test.js
```

Esses testes também são executados automaticamente no GitHub Actions em cada push e pull request.

## Legado

O protótipo Francis Tour Legends está preservado em `legacy-tour.html`, `game.js` e `rules.js`, fora do menu principal. Seus dados salvos permanecem separados. A versão brasileira preserva a chave anterior do modo MTB para compatibilidade. O jogo de estrada é um protótipo simplificado, não uma representação oficial do Tour de France. As etapas do legado incluem clima simulado (vento favorável/contrário, vento lateral, chuva e calor), que altera a pontuação das táticas e o custo energético dos ataques.

Licença MIT; veja LICENSE.
