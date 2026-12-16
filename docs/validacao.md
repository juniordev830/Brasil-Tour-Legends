# Validação e desempenho

## Testes executados

| Teste | Resultado |
| --- | --- |
| Testes Node | 9 verificações passaram. Incluem os cinco testes originais e quatro novos testes de catálogo, mapeamento, simulação e física. Todas as 189 etapas terminaram com seis ciclistas e classificação consistente. |
| Chromium desktop | O modo tático recuperou uma corrida após recarregar. O atlas exibiu mapa, fotografias e altimetria. Foram testados RN e AM, modalidades, câmeras, pausa, idiomas e quatro níveis gráficos. |
| Corrida completa em Genipabu | 3º de seis em 1 min 32,3 s. Pódio, classificação, replay e carreira persistente foram verificados no navegador. |
| Chromium com Pixel 7 emulado | Padrão Baixo, comando de pedalar por toque, interface sem rolagem horizontal, manifesto instalável e reinício offline da etapa visitada. |

## Medição da cena Rota dos Ventos

Mesmo trecho e câmera em terceira pessoa, Chromium 158 com SwiftShader na nuvem, janela 1.112 × 800 e DPR 1. Amostras de aproximadamente dois segundos com o pelotão em movimento. Tempos de GPU física e consumo de bateria não foram medidos.

| Nível | Buffer WebGL | Chamadas de desenho | Triângulos | Quadros/s aproximados | Intervalo p95 |
| --- | --- | ---: | ---: | ---: | ---: |
| Baixo | 869 × 462 | 214 | 24.840 | 20,0 | 116,7 ms |
| Médio | 1.023 × 544 | 226 | 31.494 | 10,7 | 166,7 ms |
| Alto | 1.023 × 544 | 232 | 40.150 | 6,8 | 300,0 ms |
| Ultra | 1.023 × 544 | 247 | 53.518 | 6,7 | 333,3 ms |

Na emulação Android, o canvas de 379 × 554 CSS usou um buffer de 322 × 470, com cerca de 24.804 triângulos na largada. Os números distinguem o custo relativo dos níveis no renderizador por software. O teste em aparelho físico continua necessário para medir estabilidade, consumo e taxa de quadros sustentada no Android.

O importador geográfico e o renderizador usam dados diferentes em granularidade. Consulte [método e créditos](geografia.md) para interpretar as distâncias, o ganho de elevação e as correspondências com trajetos reais.

## Refinamento das sete etapas potiguares

O relevo jogável continua baseado nos perfis do atlas. As formas da costa, das dunas, das lagoas, dos açudes e das escarpas foram adaptadas para a escala das pistas. O mar acompanha a margem em vez de cruzar a estrada. A vegetação de restinga e caatinga ganha variações próprias e as construções acompanham a superfície da malha. As rodas e os pedais passam a ter fases independentes. As pernas acompanham os pedais, os braços acompanham o guidão e a postura reage ao esforço, à frenagem e ao traçado.

Comparação com o PR #10 integrado em `10a94f9`. Chromium 158 com SwiftShader, perfil Pixel 7 emulado, qualidade Baixo, resolução WebGL de 322 × 470, seis ciclistas, mesma posição de câmera e mesmo trecho de cada etapa. São contagens de um quadro renderizado, sem extrapolar para a taxa de quadros em um aparelho físico.

| Etapa RN | Chamadas antes → depois | Triângulos antes → depois |
| --- | ---: | ---: |
| Atlântico e Falésias | 164 → 31 | 20.496 → 17.562 |
| Dunas de Genipabu | 152 → 26 | 18.010 → 16.446 |
| Rota dos Ventos | 159 → 38 | 19.256 → 19.490 |
| Agreste de Pedra | 161 → 36 | 21.534 → 18.270 |
| Coroa da Serra de Santana | 154 → 27 | 19.970 → 18.850 |
| Sol do Seridó | 156 → 28 | 19.918 → 16.952 |
| Mirantes do Alto Oeste | 163 → 33 | 21.486 → 19.530 |

As chamadas de desenho caíram cerca de 80% na média da amostra. A malha animada combina ciclista e bicicleta em um material. O renderizador descarta trechos distantes de água e abriga o relevo mais complexo em poucos vértices. A mediana de envio e sincronização de quadros em software permaneceu na faixa de 0,8 a 1,1 ms após a mudança. Essa medição curta usa um buffer pequeno e não representa FPS sustentados no Android.

Os 12 testes Node e o teste de Chromium passaram. O teste Android verifica toque, orçamento do modo Baixo e reabertura offline tanto da etapa recém-visitada quanto da etapa preservada ao atualizar o cache.
