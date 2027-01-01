# Decisão sobre o motor gráfico

A auditoria confirmou que o jogo anterior roda em HTML, CSS e JavaScript, avança por decisões táticas e grava as ações em `uci-copa-mtb-v1`. A versão histórica de estrada mantém seu armazenamento separado. Os cinco arquivos de teste originais passaram antes das mudanças.

| Tecnologia | Papel avaliado | Decisão |
| --- | --- | --- |
| [Unreal Engine 5](https://www.unrealengine.com/) | Renderização avançada e distribuição nativa. O alvo web apareceu como prévia do UE 5.9. | Migrar exigiria reescrever a camada de apresentação e manter uma cadeia de build maior. |
| [Unity](https://docs.unity3d.com/6000.0/Documentation/Manual/webgl.html) | Engine completa e plataformas nativas. O alvo web usa build próprio. | Avaliar se Android e iOS precisarem de distribuição nativa. |
| [Godot 4](https://docs.godotengine.org/en/stable/tutorials/export/exporting_for_web.html) | Motor livre. A versão web usa o renderizador Compatibility. | Alternativa nativa futura. A versão web exigiria integrar a lógica JavaScript ou portá-la. |
| [Three.js r183](https://threejs.org/docs/pages/WebGLRenderer.html) e WebGL 2 | Malhas, instâncias, câmeras, texturas e sombras integradas diretamente ao JavaScript existente. | Escolhidos. O motor carrega ao entrar numa corrida e pode ser servido por hospedagem estática. |
| [Babylon.js](https://doc.babylonjs.com/setup/support/webGPU) | Engine JavaScript com WebGL e WebGPU. | Alternativa para prototipagem em outro momento. |
| [WebGPU](https://threejs.org/manual/pages/webgpurenderer.html) | Backend futuro para cálculo e renderização. | Considerar após medições em GPUs reais e em navegadores móveis. |
| [Blender](https://docs.blender.org/manual/en/latest/addons/import_export/scene_gltf2.html) | Produção de ativos e exportação glTF. | Futuras animações e modelos detalhados. Os primeiros modelos são procedurais e originais. |
| [QGIS](https://docs.qgis.org/) e [GDAL](https://gdal.org/) | Verificação espacial, cruzamento de camadas e conversão. | GDAL prepara o mapa das UFs. QGIS pode abrir os GeoJSON e os rasters de referência. |

O teste prático mediu Three.js em Chromium desktop e Chromium com perfil emulado de Android. A tabela avalia a arquitetura de cada opção. Falta medir a mesma cena em outros motores.

## Execução e desempenho

- A corrida usa passo fixo de 1/60 s. O módulo de física funciona sem DOM e GPU. A camada gráfica recebe posição, clima e estado dos ciclistas.
- O catálogo concentra as 189 entradas e a malha do Brasil. A elevação carrega por UF ou etapa do RN. As fotos carregam sob demanda.
- Estradas e cenários são desenhados em segmentos de 112 m. A exibição limita a distância de desenho, usa instâncias para vegetação, agrupa partes estáticas dos ciclistas e omite rivais distantes.
- Baixo, Médio, Alto e Ultra ajustam resolução, densidade, distância e sombras. Baixo é o padrão em Android e telas de toque. O nível Baixo usa sombras de contato.
- A PWA usa HTTPS ou localhost, instala o shell e guarda etapas visitadas. O histórico de carreira usa armazenamento local.
- Rótulos da interface do atlas estão em PT-BR, inglês e espanhol. Nomes e descrições culturais permanecem em português.

## Limites da versão

A carreira 3D registra colocação e tempo por etapa. O catálogo deriva os totais nacional e por estado, a contagem no seletor de UF e a etiqueta de etapa concluída dos resultados de carreira validados, sem armazenar uma segunda contagem. A escolha da primeira pendente utiliza o mesmo histórico validado e a ordem do catálogo, restrita à UF atual. O campeonato tático oferece solo/dupla, sete etapas acumuladas e uma carreira nacional. O 3D tem suas próprias corridas individuais. Faltam estratégia coletiva elaborada e temporada 3D com regras acumuladas.

Os gráficos usam geometria e animações procedurais. Modelagem artística detalhada, levantamento de vias fora do RN, instrumentação em aparelhos físicos e empacotamento nativo continuam pendentes. A distribuição PC é pelo navegador e a instalação Android é PWA. A expansão para iOS precisa testar toque, armazenamento e WebGL no Safari em aparelho real.

Na corrida 3D, Esc pausa/retoma mesmo quando o foco está em um botão da corrida; campos de formulário e seletores mantêm o tratamento nativo. O cache PWA tem sua versão atualizada junto das alterações de interface.
