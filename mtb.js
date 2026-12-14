function createMTB() {
  const eventData = [
    { uf: "AC", name: "Acre", region: "Norte", base: "Rio Branco", terrain: "Floresta amazônica", technical: 1.15, altitude: 1.0 },
    { uf: "AP", name: "Amapá", region: "Norte", base: "Macapá", terrain: "Floresta e savana", technical: 1.05, altitude: 1.0 },
    { uf: "AM", name: "Amazonas", region: "Norte", base: "Presidente Figueiredo", terrain: "Floresta úmida", technical: 1.25, altitude: 1.1 },
    { uf: "PA", name: "Pará", region: "Norte", base: "Santarém", terrain: "Floresta e areia", technical: 1.15, altitude: 1.15 },
    { uf: "RO", name: "Rondônia", region: "Norte", base: "Ji-Paraná", terrain: "Floresta e terra", technical: 1.1, altitude: 1.1 },
    { uf: "RR", name: "Roraima", region: "Norte", base: "Boa Vista", terrain: "Lavrado e serras", technical: 1.0, altitude: 1.2 },
    { uf: "TO", name: "Tocantins", region: "Norte", base: "Ponte Alta do Tocantins", terrain: "Cerrado e areia", technical: 1.18, altitude: 1.12 },
    { uf: "AL", name: "Alagoas", region: "Nordeste", base: "Piranhas", terrain: "Caatinga e cânions", technical: 1.12, altitude: 1.25 },
    { uf: "BA", name: "Bahia", region: "Nordeste", base: "Lençóis", terrain: "Chapada Diamantina", technical: 1.28, altitude: 1.55 },
    { uf: "CE", name: "Ceará", region: "Nordeste", base: "Guaramiranga", terrain: "Serra e mata", technical: 1.15, altitude: 1.45 },
    { uf: "MA", name: "Maranhão", region: "Nordeste", base: "Barreirinhas", terrain: "Areia e restinga", technical: 1.25, altitude: 0.8 },
    { uf: "PB", name: "Paraíba", region: "Nordeste", base: "Cabaceiras", terrain: "Cariri e serras", technical: 1.2, altitude: 1.3 },
    { uf: "PE", name: "Pernambuco", region: "Nordeste", base: "Triunfo", terrain: "Sertão e serra", technical: 1.2, altitude: 1.4 },
    { uf: "PI", name: "Piauí", region: "Nordeste", base: "São Raimundo Nonato", terrain: "Caatinga e rochas", technical: 1.16, altitude: 1.25 },
    { uf: "RN", name: "Rio Grande do Norte", region: "Nordeste", base: "Martins", terrain: "Dunas, caatinga e serras", technical: 1.15, altitude: 1.25 },
    { uf: "SE", name: "Sergipe", region: "Nordeste", base: "Canindé de São Francisco", terrain: "Sertão e cânions", technical: 1.08, altitude: 1.2 },
    { uf: "DF", name: "Distrito Federal", region: "Centro-Oeste", base: "Brasília", terrain: "Cerrado e trilhas", technical: 1.0, altitude: 1.1 },
    { uf: "GO", name: "Goiás", region: "Centro-Oeste", base: "Pirenópolis", terrain: "Cerrado e serras", technical: 1.15, altitude: 1.4 },
    { uf: "MT", name: "Mato Grosso", region: "Centro-Oeste", base: "Chapada dos Guimarães", terrain: "Chapada e cerrado", technical: 1.16, altitude: 1.4 },
    { uf: "MS", name: "Mato Grosso do Sul", region: "Centro-Oeste", base: "Bonito", terrain: "Cerrado e calcário", technical: 1.06, altitude: 1.12 },
    { uf: "ES", name: "Espírito Santo", region: "Sudeste", base: "Domingos Martins", terrain: "Montanhas e mata", technical: 1.25, altitude: 1.55 },
    { uf: "MG", name: "Minas Gerais", region: "Sudeste", base: "Conceição do Mato Dentro", terrain: "Espinhaço e rochas", technical: 1.3, altitude: 1.65 },
    { uf: "RJ", name: "Rio de Janeiro", region: "Sudeste", base: "Petrópolis", terrain: "Serra e Mata Atlântica", technical: 1.27, altitude: 1.65 },
    { uf: "SP", name: "São Paulo", region: "Sudeste", base: "São Bento do Sapucaí", terrain: "Mantiqueira", technical: 1.22, altitude: 1.55 },
    { uf: "PR", name: "Paraná", region: "Sul", base: "Morretes", terrain: "Serra do Mar", technical: 1.2, altitude: 1.45 },
    { uf: "RS", name: "Rio Grande do Sul", region: "Sul", base: "Cambará do Sul", terrain: "Campos e cânions", technical: 1.16, altitude: 1.4 },
    { uf: "SC", name: "Santa Catarina", region: "Sul", base: "Urubici", terrain: "Serra catarinense", technical: 1.3, altitude: 1.7 }
  ];

  const routeLegKm = [22, 28, 30, 34, 32, 30, 24];
  const scenicRoutes = {
    AC: [
      ["Praça Povos da Floresta", "Memória dos povos indígenas e da floresta acreana"],
      ["Mercado Velho", "Arquitetura e sabores do ciclo da borracha"],
      ["Parque Ambiental Chico Mendes", "Floresta amazônica e memória do líder seringueiro"],
      ["Horto Florestal", "Trilhas urbanas entre árvores nativas"],
      ["Gameleira", "Marco histórico às margens do rio Acre"],
      ["Passarela Joaquim Macedo", "Paisagem ribeirinha e encontro dos rios"],
      ["Praça da Revolução", "Centro cívico e patrimônio de Rio Branco"]
    ],
    AP: [
      ["Fortaleza de São José", "Fortificação colonial e história da Amazônia"],
      ["Orla do Amazonas", "Paisagem do maior rio da região"],
      ["Marco Zero do Equador", "Monumento da linha equatorial"],
      ["Museu Sacaca", "Culturas e conhecimentos tradicionais amazônicos"],
      ["Curiaú", "Território quilombola e tradições afro-amapaenses"],
      ["Complexo do Araxá", "Orla, marés e cultura ribeirinha"],
      ["Praça Floriano Peixoto", "Lago e memória urbana de Macapá"]
    ],
    AM: [
      ["Corredeira do Urubuí", "Rios e corredeiras de Presidente Figueiredo"],
      ["Cachoeira de Iracema", "Quedas d'água em floresta amazônica"],
      ["Caverna do Maroaga", "Paisagem de arenito e mata"],
      ["Gruta da Judéia", "Formações naturais e trilhas da região"],
      ["Cachoeira da Asframa", "Circuito de águas cercado por floresta"],
      ["Balneário do Urubuí", "Vida de rio e lazer regional"],
      ["Praça da Vitória", "Centro comunitário de Presidente Figueiredo"]
    ],
    PA: [
      ["Centro Cultural João Fona", "Acervo arqueológico e história do Baixo Amazonas"],
      ["Mercado 2000", "Sabores e comércio popular de Santarém"],
      ["Alter do Chão", "Cultura tapajônica e praias do rio Tapajós"],
      ["Ponta do Cururu", "Paisagem de praias e águas amazônicas"],
      ["Ponta de Pedras", "Comunidades e praias do Tapajós"],
      ["Serra da Piroca", "Vista panorâmica da região de Alter do Chão"],
      ["Orla de Santarém", "Encontro paisagístico dos rios Tapajós e Amazonas"]
    ],
    RO: [
      ["Museu das Comunicações", "Memória de Marechal Rondon e das comunicações"],
      ["Beira Rio Cultural", "Paisagem e vida às margens do rio Machado"],
      ["Parque Ecológico", "Cerrado e floresta no entorno urbano"],
      ["Casa do Artesão", "Artesanato e produção cultural rondoniense"],
      ["Nova Londrina", "Paisagem rural e comunidades do município"],
      ["Praça Dominguinhos", "Convivência e cultura local"],
      ["Orla do rio Machado", "Ciclo urbano junto às águas de Ji-Paraná"]
    ],
    RR: [
      ["Praça das Águas", "Arquitetura cívica e memória de Boa Vista"],
      ["Orla Taumanan", "Paisagem do rio Branco"],
      ["Parque Anauá", "Espaço cultural e de eventos de Roraima"],
      ["Monumento aos Pioneiros", "Memória das comunidades que formaram o estado"],
      ["Praia Grande", "Praias sazonais e paisagem do rio Branco"],
      ["Parque Ecológico Bosque dos Papagaios", "Cerrado e fauna regional"],
      ["Praça do Centro Cívico", "Conjunto urbano planejado de Boa Vista"]
    ],
    TO: [
      ["Centro de Ponte Alta", "Cultura sertaneja e artesanato do Jalapão"],
      ["Cachoeira da Velha", "Queda d'água no rio Novo"],
      ["Prainha do rio Novo", "Paisagem de cerrado e águas claras"],
      ["Dunas do Jalapão", "Dunas douradas e campos de cerrado"],
      ["Comunidade Mumbuca", "Tradição comunitária do artesanato de capim-dourado"],
      ["Serra do Espírito Santo", "Mirantes sobre o cerrado jalapoeiro"],
      ["Praça da Cultura", "Encontro comunitário em Ponte Alta"]
    ],
    AL: [
      ["Centro histórico de Piranhas", "Casario colorido e patrimônio ribeirinho"],
      ["Museu do Sertão", "Memória da navegação e do sertão alagoano"],
      ["Usina de Angiquinho", "Patrimônio da antiga geração hidrelétrica"],
      ["Mirante Secular", "Vista do cânion do rio São Francisco"],
      ["Centro de Artesanato", "Trabalhos e tradições do sertão"],
      ["Estação ferroviária", "Memória da ferrovia e do desenvolvimento regional"],
      ["Orla do São Francisco", "Paisagem do Velho Chico junto à cidade"]
    ],
    BA: [
      ["Centro histórico de Lençóis", "Casario e memória do ciclo do diamante"],
      ["Ribeirão do Meio", "Poços naturais e trilhas da Chapada"],
      ["Serrano", "Paisagem de piscinas naturais e rochas"],
      ["Cachoeira da Primavera", "Queda d'água entre a vegetação da Chapada"],
      ["Mucugezinho", "Riacho e formações rochosas"],
      ["Morro do Pai Inácio", "Mirante emblemático da Chapada Diamantina"],
      ["Praça Horácio de Mattos", "Arquitetura e vida cultural de Lençóis"]
    ],
    CE: [
      ["Praça de Guaramiranga", "Casario serrano e tradições locais"],
      ["Mosteiro dos Jesuítas", "Patrimônio histórico e religioso de Baturité"],
      ["Pico Alto", "Mirante sobre a serra de Baturité"],
      ["Parque das Trilhas", "Mata atlântica serrana e caminhos naturais"],
      ["Centro de Pacoti", "Arquitetura e cultura da serra"],
      ["Praça de Mulungu", "Paisagem cafeeira e convivência local"],
      ["Igreja Matriz de Guaramiranga", "Marco cultural no centro da cidade"]
    ],
    MA: [
      ["Centro de Barreirinhas", "Cultura e comércio às margens do rio Preguiças"],
      ["Beira-Rio", "Paisagem fluvial e embarcações regionais"],
      ["Vassouras", "Pequenos Lençóis e comunidades ribeirinhas"],
      ["Mandacaru", "Farol e vistas do litoral maranhense"],
      ["Caburé", "Paisagem entre o rio Preguiças e o mar"],
      ["Lagoa de Barreirinhas", "Dunas e lagoas sazonais dos Lençóis"],
      ["Praça da Matriz", "Retorno ao patrimônio urbano da cidade"]
    ],
    PB: [
      ["Centro de Cabaceiras", "Casario do Cariri e memória sertaneja"],
      ["Lajedo do Pai Mateus", "Inscrições rupestres e formações graníticas"],
      ["Sítio Bravo", "Paisagem de lajedos e vegetação da caatinga"],
      ["Roliúde Nordestina", "Memória das produções audiovisuais regionais"],
      ["Museu Histórico de Cabaceiras", "História e cultura do Cariri paraibano"],
      ["Igreja de Nossa Senhora da Conceição", "Patrimônio religioso local"],
      ["Praça do Bode", "Artesanato, criação caprina e identidade do Cariri"]
    ],
    PE: [
      ["Centro histórico de Triunfo", "Casario e cultura do Sertão do Pajeú"],
      ["Cine Theatro Guarany", "Patrimônio cultural e cinematográfico"],
      ["Açude João Barbosa", "Paisagem urbana e memória sertaneja"],
      ["Pico do Papagaio", "Mirante serrano e trilhas de altitude"],
      ["Engenho São Pedro", "Memória rural e arquitetura histórica"],
      ["Casa Grande das Almas", "Patrimônio arquitetônico do município"],
      ["Praça Carolino Campos", "Convivência e história de Triunfo"]
    ],
    PI: [
      ["Museu da Natureza", "História natural e arqueologia da região"],
      ["Boqueirão da Pedra Furada", "Paisagem e sítio arqueológico da Serra da Capivara"],
      ["Trilha do Baixão das Andorinhas", "Cânions e paredões do parque"],
      ["Cerâmica Serra da Capivara", "Artesanato inspirado no patrimônio arqueológico"],
      ["Sítio do Meio", "Registros arqueológicos e paisagem da caatinga"],
      ["Toca do Boqueirão do Sítio da Pedra Furada", "Arte rupestre e memória ancestral"],
      ["Centro de São Raimundo Nonato", "Cultura e história do sertão piauiense"]
    ],
    RN: [
      ["Mirante do Canto", "Vista das serras e do sertão potiguar"],
      ["Centro histórico de Martins", "Casario e memória da serra"],
      ["Casa de Pedra", "Formação natural e tradição local"],
      ["Museu Histórico de Martins", "Patrimônio e memória regional"],
      ["Cachoeira de Umarizeira", "Paisagem serrana e águas sazonais"],
      ["Mirante do Carrasco", "Vegetação de altitude e horizonte sertanejo"],
      ["Praça Almino Afonso", "Ponto de encontro e cultura de Martins"]
    ],
    SE: [
      ["Museu de Arqueologia de Xingó", "Acervo sobre os povos do baixo São Francisco"],
      ["Orla de Canindé", "Paisagem do rio São Francisco"],
      ["Cânion de Xingó", "Paredões e águas represadas do Velho Chico"],
      ["Centro de Artesanato", "Tradições e trabalhos do sertão sergipano"],
      ["Grota do Angico", "Memória do cangaço e trilhas da caatinga"],
      ["Memorial da Rota do Cangaço", "História regional de Lampião e Maria Bonita"],
      ["Praça de Canindé", "Cultura ribeirinha e vida comunitária"]
    ],
    DF: [
      ["Praça dos Três Poderes", "Conjunto cívico de Brasília"],
      ["Catedral Metropolitana", "Arquitetura modernista e patrimônio cultural"],
      ["Memorial JK", "Memória da construção da capital"],
      ["Parque da Cidade", "Paisagem urbana e espaços de lazer"],
      ["Ermida Dom Bosco", "Mirante sobre o lago Paranoá"],
      ["Parque Nacional de Brasília", "Cerrado e nascentes do Distrito Federal"],
      ["Torre de TV", "Feira de artesanato e vista do eixo monumental"]
    ],
    GO: [
      ["Centro histórico de Pirenópolis", "Casario colonial e patrimônio goiano"],
      ["Igreja Matriz de Nossa Senhora do Rosário", "Arquitetura religiosa e memória local"],
      ["Museu das Cavalhadas", "Tradição das festas equestres de Pirenópolis"],
      ["Parque Estadual dos Pireneus", "Cerrado de altitude e mirantes"],
      ["Cachoeira do Abade", "Trilhas e quedas d'água do cerrado"],
      ["Fazenda Babilônia", "Patrimônio rural e história regional"],
      ["Rua do Lazer", "Gastronomia e cultura do centro histórico"]
    ],
    MT: [
      ["Centro de Chapada dos Guimarães", "Arquitetura e cultura mato-grossense"],
      ["Cachoeira Véu de Noiva", "Queda d'água no Parque Nacional"],
      ["Cidade de Pedra", "Formações de arenito do cerrado"],
      ["Centro Geodésico da América do Sul", "Mirante e referência geográfica regional"],
      ["Circuito das Cachoeiras", "Trilhas e águas da Chapada"],
      ["Morro dos Ventos", "Paisagem de paredões e planalto"],
      ["Praça Dom Wunibaldo", "Memória e convivência no centro da cidade"]
    ],
    MS: [
      ["Praça da Liberdade", "Monumento das piraputangas e cultura de Bonito"],
      ["Gruta de São Miguel", "Cavernas e formações calcárias"],
      ["Gruta do Lago Azul", "Patrimônio natural e águas de tom intenso"],
      ["Projeto Jiboia", "Educação ambiental e fauna do Pantanal"],
      ["Balneário Municipal", "Rio Formoso e paisagem cárstica"],
      ["Aquário Natural", "Nascentes e ecossistemas de água cristalina"],
      ["Casa da Memória Raída", "Memória e cultura da comunidade de Bonito"]
    ],
    ES: [
      ["Praça Arthur Gerhardt", "Centro histórico e imigração de montanha"],
      ["Casa da Cultura", "Memória das comunidades pomeranas e italianas"],
      ["Rota do Lagarto", "Paisagem rural e vistas da Pedra Azul"],
      ["Parque Estadual da Pedra Azul", "Mata atlântica e formação rochosa"],
      ["Campinho", "Arquitetura e tradições da serra capixaba"],
      ["Cascata do Galo", "Queda d'água e floresta de montanha"],
      ["Rua de Lazer", "Gastronomia e cultura de Domingos Martins"]
    ],
    MG: [
      ["Centro histórico de Conceição do Mato Dentro", "Casario e memória do ciclo do ouro"],
      ["Igreja Matriz de Nossa Senhora da Conceição", "Patrimônio religioso e arquitetura colonial"],
      ["Parque Natural Municipal do Tabuleiro", "Serra do Espinhaço e paisagem de altitude"],
      ["Cachoeira do Tabuleiro", "Uma das grandes quedas d'água de Minas Gerais"],
      ["Alto do Cruzeiro", "Vista da cidade e das montanhas do Espinhaço"],
      ["Mercado Municipal", "Sabores e produção cultural mineira"],
      ["Praça da Saudade", "Convivência e patrimônio do município"]
    ],
    RJ: [
      ["Museu Imperial", "Patrimônio histórico do período imperial"],
      ["Palácio de Cristal", "Arquitetura e jardins do centro histórico"],
      ["Catedral de São Pedro de Alcântara", "Arte sacra e memória petropolitana"],
      ["Museu Casa de Santos Dumont", "História da aviação e cultura brasileira"],
      ["Palácio Quitandinha", "Arquitetura e memória cultural do século XX"],
      ["Vale do Bonfim", "Paisagem rural aos pés da Serra dos Órgãos"],
      ["Parque Nacional da Serra dos Órgãos", "Floresta atlântica e montanhas"]
    ],
    SP: [
      ["Centro de São Bento do Sapucaí", "Casario serrano e cultura da Mantiqueira"],
      ["Capelinha de Mosaico", "Arte comunitária e patrimônio local"],
      ["Bauzinho", "Mirante para a formação da Pedra do Baú"],
      ["Pedra do Baú", "Monumento natural da Serra da Mantiqueira"],
      ["Bairro do Paiol Grande", "Paisagem rural e tradições de montanha"],
      ["Cachoeira dos Amores", "Trilhas e águas da Mantiqueira"],
      ["Praça Cônego Bento", "Memória e convivência no centro"]
    ],
    PR: [
      ["Centro histórico de Morretes", "Casario colonial e culinária do barreado"],
      ["Estrada da Graciosa", "Caminho histórico pela Serra do Mar"],
      ["Porto de Cima", "Memória ferroviária e paisagem do Nhundiaquara"],
      ["Parque Estadual Pico do Marumbi", "Montanhas e floresta atlântica"],
      ["Centro histórico de Antonina", "Patrimônio portuário e cultura caiçara"],
      ["Praça Coronel Macedo", "Arquitetura e vida cultural de Antonina"],
      ["Rio Nhundiaquara", "Paisagem fluvial e retorno a Morretes"]
    ],
    RS: [
      ["Centro de Cambará do Sul", "Cultura dos campos de cima da serra"],
      ["Parque Nacional de Aparados da Serra", "Cânion Itaimbezinho e mata de araucárias"],
      ["Trilha do Vértice", "Mirantes sobre os paredões do Itaimbezinho"],
      ["Cânion Fortaleza", "Campos de altitude e grandes escarpas"],
      ["Museu Municipal Irmã Tarcila", "Memória e história dos tropeiros"],
      ["Passo da Ilha", "Paisagem fluvial e campos sulinos"],
      ["Praça Central", "Tradições gaúchas e convivência local"]
    ],
    SC: [
      ["Centro de Urubici", "Cultura serrana e arquitetura local"],
      ["Cascata do Avencal", "Queda d'água e paredões da serra"],
      ["Inscrições Rupestres", "Registros arqueológicos da região"],
      ["Gruta Nossa Senhora de Lourdes", "Tradição religiosa em paisagem natural"],
      ["Morro da Igreja", "Mirante de altitude da Serra Catarinense"],
      ["Serra do Corvo Branco", "Estrada cênica entre paredões rochosos"],
      ["Morro do Campestre", "Formações de arenito e campos de altitude"]
    ]
  };

  const stageTemplates = [
    { title: "Prólogo", km: 22, gain: 420 },
    { title: "Maratona", km: 82, gain: 1250 },
    { title: "Trilhas técnicas", km: 66, gain: 1500 },
    { title: "Etapa rainha", km: 105, gain: 2200 },
    { title: "Resistência", km: 88, gain: 1350 },
    { title: "Subidas", km: 73, gain: 1800 },
    { title: "Final", km: 58, gain: 950 }
  ];

  const events = eventData.map(event => {
    const { altitude, ...eventInfo } = event;
    const route = scenicRoutes[event.uf];
    if (!route || route.length !== stageTemplates.length) {
      throw new Error("Missing seven-stop scenic route for " + event.uf);
    }
    let routeFrom = event.base;
    return {
      ...eventInfo,
      routeKm: routeLegKm.reduce((total, km) => total + km, 0),
      stages: stageTemplates.map((template, index) => {
        const [routeTo, highlight] = route[index];
        const stage = {
          title: template.title,
          km: routeLegKm[index],
          gain: Math.round(template.gain * altitude / 10) * 10,
          technical: Math.min(1.6, event.technical + (index === 2 ? 0.15 : 0)),
          routeFrom,
          routeTo,
          highlight
        };
        routeFrom = routeTo;
        return stage;
      })
    };
  });
  const riders = ["Você", "L. Martins", "G. Moreau", "T. Ribeiro", "M. Duarte", "P. Laurent"];
  const tactics = {
    save: { speed: 0.88, cost: -3 },
    steady: { speed: 1, cost: 5 },
    attack: { speed: 1.13, cost: 12 }
  };
  const stageCount = stageTemplates.length;
  const sectorsPerStage = 4;
  const recovery = { energy: 24, partner: 24, fatigue: 20 };
  const championshipPoints = [100, 75, 60, 45, 35, 25];

  const clamp = value => Math.max(0, Math.min(100, value));
  const boundedFactor = (value, min, max) => Math.max(min, Math.min(max, value));

  function start(uf, mode, loadout = {}) {
    if (!events.some(event => event.uf === uf) || !["solo", "duo"].includes(mode)) return null;
    return {
      uf,
      mode,
      equipment: {
        bikeId: loadout.bikeId || "starter",
        supplementId: loadout.supplementId || null,
        speedFactor: boundedFactor(Number.isFinite(loadout.speedFactor) ? loadout.speedFactor : 1, 1, 1.1),
        fatigueFactor: boundedFactor(Number.isFinite(loadout.fatigueFactor) ? loadout.fatigueFactor : 1, 0.8, 1)
      },
      stage: 0,
      sector: 0,
      energy: 100,
      fatigue: 0,
      partner: 100,
      elapsed: 0,
      times: riders.map(() => 0),
      history: [],
      done: false,
      rank: null
    };
  }

  function order(times) {
    return times.map((_, index) => index).sort((a, b) => times[a] - times[b] || a - b);
  }

  function nextEventUF(uf) {
    const index = events.findIndex(event => event.uf === uf);
    return index < 0 ? null : events[(index + 1) % events.length].uf;
  }

  function sectorBaseSeconds(stage) {
    return stage.km / sectorsPerStage / (24 / stage.technical) * 3600
      + stage.gain / sectorsPerStage * 0.6;
  }

  function riderSpeed(state, tactic) {
    return tactic.speed * state.equipment.speedFactor * Math.max(
      0.62,
      1 - state.fatigue / 300 - Math.max(0, 25 - state.energy) / 180
    );
  }

  function partnerSpeed(state) {
    return Math.max(
      0.62,
      1.02 - state.fatigue / 340 - Math.max(0, 30 - state.partner) / 140
    );
  }

  function calculateStageTimes(state, event, stage) {
    const baseline = sectorBaseSeconds(stage) * sectorsPerStage;
    const rivalTimes = riders.slice(1).map((_, index) => {
      const variation = Math.sin((state.stage + 1) * (index + 2) + event.technical) * 0.045;
      const pace = 1 + index * 0.025 + variation;
      return Math.round(baseline * pace);
    });

    return [state.elapsed, ...rivalTimes];
  }

  function completeStage(state, event, stage) {
    const stageTimes = calculateStageTimes(state, event, stage);
    const totalTimes = state.times.map((time, index) => time + stageTimes[index]);
    const stageRank = order(stageTimes).indexOf(0) + 1;
    const next = {
      ...state,
      times: totalTimes,
      history: [...state.history, {
        stage: state.stage + 1,
        times: stageTimes,
        rank: stageRank
      }],
      rank: order(totalTimes).indexOf(0) + 1,
      elapsed: 0,
      sector: 0
    };

    if (state.stage === stageCount - 1) {
      next.done = true;
      return next;
    }

    next.stage += 1;
    next.energy = clamp(next.energy + recovery.energy);
    next.partner = clamp(next.partner + recovery.partner);
    next.fatigue = clamp(next.fatigue - recovery.fatigue);
    return next;
  }

  function ride(state, tacticName) {
    const tactic = tactics[tacticName];
    if (!state || state.done || !Object.hasOwn(tactics, tacticName)) return state;

    const event = events.find(candidate => candidate.uf === state.uf);
    const stage = event.stages[state.stage];
    const speed = state.mode === "duo"
      ? Math.min(riderSpeed(state, tactic), partnerSpeed(state))
      : riderSpeed(state, tactic);
    const next = {
      ...state,
      times: [...state.times],
      history: [...state.history]
    };

    next.elapsed += Math.round(sectorBaseSeconds(stage) / speed);
    next.energy = clamp(state.energy - tactic.cost * stage.technical);
    next.fatigue = clamp(
      state.fatigue + Math.max(0, tactic.cost) * 0.7 * state.equipment.fatigueFactor
        - (tactic.cost < 0 ? 3 : 0)
    );
    next.partner = clamp(state.partner - (tactic.cost < 0 ? -4 : tactic.cost * 0.83));
    next.sector += 1;

    if (next.sector === sectorsPerStage) return completeStage(next, event, stage);
    return next;
  }

  function points(rank) {
    return championshipPoints[rank - 1] || 0;
  }

  return { events, riders, start, ride, order, points, nextEventUF };
}

const MTB = createMTB();
if (typeof module !== "undefined") module.exports = MTB;
