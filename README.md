# Brazil Cycling Legends

Simulador independente de ciclismo. Explore 189 etapas nos 26 estados e no Distrito Federal, das dunas de Genipabu às serras do Sul.

## Jogar

```sh
python -m http.server 8080
```

Abra [http://localhost:8080/atlas.html](http://localhost:8080/atlas.html) para selecionar etapa, modalidade, equipe, ciclista e pneus. Use W ou ↑ para pedalar, S ou ↓ para frear, A/D para virar, Shift para sprint, F para beber, G para se alimentar, C para trocar de câmera e Esc para pausar.

No Android, abra o atlas por HTTPS no Chrome. Use os botões de toque e o item **Instalar app** ou **Adicionar à tela inicial** do navegador. A qualidade Baixo é o padrão em celulares. O cache permite voltar a etapas visitadas sem rede.

O [Campeonato tático](index.html) também funciona por arquivo local. Inclui solo e dupla, escolha de ritmo por setor, classificação acumulada e carreira nacional. O endereço antigo `copa.html` leva ao campeonato. O protótipo histórico de estrada está em `legacy-tour.html`.

## Geografia e corrida

- Atlas com imagem de satélite do Brasil, limites estaduais, altimetria regional em todas as etapas e sete traçados de referência no RN. A pista 3D usa terreno e percursos adaptados. [Mapas, dados e créditos](docs/geografia.md).
- MTB, Gravel e Estrada com características próprias. Equipes e atletas fictícios, vento, calor, chuva, lama, vácuo, fadiga, hidratação, abastecimento, desgaste, furos e quedas simuladas.
- Seis participantes por prova, sete modos de câmera, replay de sessão, classificação, pódio e carreira local. Quatro níveis gráficos e três idiomas na interface do atlas. [Arquitetura e escopo](docs/arquitetura.md). [Relatório de validação e desempenho](docs/validacao.md).

## Testes

```sh
node --test
npm install --no-save --no-package-lock playwright
npx playwright install chromium
node tests/browser-smoke.mjs
```

O teste de navegador aceita `BCL_CHROMIUM` e `BCL_EVIDENCE` para usar outro Chromium e gravar evidências.

[Licença do código](LICENSE) · [Licenças de dados e imagens](docs/geografia.md#fontes-e-licenças)
