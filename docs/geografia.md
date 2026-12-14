# Atlas geográfico

As 189 entradas em [corredores](../data/corridors.tsv) registram duas referências territoriais, a paisagem e o piso simulado de cada etapa. Para etapas locais, as referências podem pertencer ao mesmo município. Brasília usa sete pontos próprios.

| Camada | Cobertura | Interpretação |
| --- | --- | --- |
| Limites | 27 UFs | Malha municipal do IBGE compilada no Geodata BR e simplificada. |
| Imagem de satélite | Brasil | Mosaico MODIS de julho de 2004. O mapa usa o recorte georreferenciado e o terreno 3D usa amostras locais para ajustar a cor da vegetação. |
| Elevação regional | 182 etapas fora do RN | Grades Mapzen de 39 × 11 amostras na vizinhança da primeira referência. A linha central do gráfico é um transecto sobre a grade. |
| Traçado e altimetria | Sete etapas do RN | GeoJSON roteado com perfil de bicicleta, distância da polilinha e grade transversal de elevação Copernicus. O ganho de elevação usa um filtro de cinco amostras. |
| Corrida 3D | 189 etapas | Pista de cerca de 1–1,26 km com trecho de altimetria e relevo lateral. Curvas, extensão, construções, vegetação, clima e piso recebem adaptações para o jogo. |

As conectividades viárias, os tipos de pavimento e as permissões de acesso dos 182 corredores fora do RN continuam em avaliação. No RN o roteador conecta os pontos selecionados e admite trechos de bicicleta empurrada. O acesso e o pavimento exigem conferência local. Parques, sítios arqueológicos e terras protegidas entram como referências paisagísticas onde aplicável. Os botões Google Maps abrem consultas externas.

## Rio Grande do Norte

| ID | Etapa | Seleção cênica |
| --- | --- | --- |
| RN-01 | Atlântico e Falésias | Natal, Ponta Negra, Tibau do Sul e Pipa. Orla urbana e horizonte de falésias. |
| RN-02 | Dunas de Genipabu | Extremoz, Genipabu, Pitangui e região de Jacumã. Dunas brancas e coqueirais. A APA possui regras próprias. |
| RN-03 | Rota dos Ventos | Maracajaú, Touros e São Miguel do Gostoso. Vegetação costeira e turbinas no horizonte. |
| RN-04 | Agreste de Pedra | Santa Cruz, Serra de São Bento e Passa e Fica. Afloramentos e transição de vegetação. A âncora intermediária foi aproximada em 440 m pelo roteador. |
| RN-05 | Coroa da Serra de Santana | Currais Novos, Lagoa Nova e Cerro Corá. Rampas de acesso à chapada e mirantes. |
| RN-06 | Sol do Seridó | Currais Novos, Acari e Caicó. Reservatórios, caatinga e luz de fim de tarde. Gargalheiras serve de referência visual. |
| RN-07 | Mirantes do Alto Oeste | Martins, Portalegre e Apodi. Encostas, rochas e baixadas do Apodi. O Lajedo de Soledade é referência geológica regional. |

O [GeoJSON](../data/rn/routes.geojson) inclui os modos de roteamento e o deslocamento entre pontos de referência e os ajustes à via. Os JSONs de terreno guardam longitude, latitude e onze elevações transversais em metros.

## Fontes e licenças

- [IBGE, Malha Municipal](https://www.ibge.gov.br/geociencias/organizacao-do-territorio/malhas-territoriais/15774-malhas.html), [IBGE, Biomas](https://www.ibge.gov.br/geociencias/informacoes-ambientais/vegetacao/15842-biomas.html) e [Geodata BR, malha municipal CC0](https://github.com/tbrugz/geodata-br). A malha simplificada serve à navegação. Os centros das geometrias municipais são âncoras editoriais.
- [Ministério do Turismo, Mapa do Turismo Brasileiro](https://www.mapa.turismo.gov.br/mapa/init.html), [Governo do RN, Turismo](https://www.rn.gov.br/postagem/turismo/), [INSA, Geoparque Seridó](https://www.gov.br/insa/pt-br/assuntos/noticias/geoparque-serido-no-rio-grande-do-norte-entra-para-rede-global-da-unesco) e [ICMBio, mapa e planos de unidades de conservação](https://www.gov.br/icmbio/pt-br/assuntos/unidade-de-conservacao/navegue-pelo-mapa).
- © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). A geometria derivada está disponível em [GeoJSON](../data/rn/routes.geojson). Origem do cálculo [FOSSGIS / OSRM](https://routing.openstreetmap.de/about.html). A licença MIT abrange o código.
- Produced using Copernicus WorldDEM™-90 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved. [Dados](https://registry.opendata.aws/copernicus-dem/) · [licença GLO-90](https://dataspace.copernicus.eu/sites/default/files/media/files/2025-06/copernicus_contributing_mission_data_access_v2_cop_dem_licenses.pdf).
- [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/), acessado em dezembro de 2026. SRTM e GMTED2010 courtesy of the U.S. Geological Survey, ETOPO1 courtesy of NOAA. [Créditos do mosaico](https://github.com/tilezen/joerd/blob/master/docs/attribution.md).
- [NASA Earth Observatory, Blue Marble Next Generation](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-map/). Recorte do [mosaico de julho de 2004](https://assets.science.nasa.gov/content/dam/science/esd/eo/images/bmng/bmng-base/july/world.200407.3x5400x2700.jpg), convertido para WebP. Crédito NASA Earth Observatory, Reto Stöckli e colaboradores. [Diretrizes de mídia da NASA](https://www.nasa.gov/nasa-brand-center/images-and-media/).
- Fotografias documentais redimensionadas para WebP. [Autores, páginas originais e licenças](../data/photos.mjs). A capa litorânea é arte conceitual gerada para o projeto. As capturas de corrida vêm do renderizador.
- [Google Geo Guidelines](https://about.google/brand-resource-center/products-and-services/geo-guidelines/). As consultas ao Google Maps abrem em uma aba externa. A cartografia, a imagem de satélite e os modelos distribuídos vêm das fontes acima.

## Reproduzir os dados

1. Baixe o GeoJSON nacional do Geodata BR e execute `/usr/bin/python3 tools/build-atlas.py geojs-100-mun.json` com os bindings Python do GDAL.
2. Execute `python tools/import-rn.py caminho-do-cache --fetch` com Pillow. O cálculo usa `tools/rn-waypoints.json` e guarda os rasters e as rotas de origem no cache.
3. Execute `python tools/import-national.py caminho-do-cache` com Pillow e acesso ao S3 público.
4. Execute `python tools/build-colors.py` para atualizar as amostras de paleta do recorte Blue Marble.
