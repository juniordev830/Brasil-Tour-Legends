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
