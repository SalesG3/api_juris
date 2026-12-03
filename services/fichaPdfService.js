const pdfmake = require('pdfmake');
const Roboto = require('pdfmake/fonts/Roboto');

pdfmake.addFonts(Roboto);

function formatarData(dataIso) {
  if (!dataIso) return '—';
  const texto = dataIso instanceof Date ? dataIso.toISOString() : String(dataIso);
  const partes = texto.split('T')[0].split('-');
  if (partes.length !== 3) return texto;
  return `${partes[2]}/${partes[1]}/${partes[0]}`;
}

function listaMarcados(obj, mapa) {
  if (!obj) return '';
  return mapa
    .filter(([chave]) => !!obj[chave])
    .map(([, label]) => label)
    .join(', ');
}

function juntarLista(partes) {
  return partes.filter((p) => p && String(p).trim() !== '').join(' | ');
}

function faixaSecao(titulo) {
  return {
    table: {
      widths: ['*'],
      body: [
        [
          {
            text: titulo,
            bold: true,
            fontSize: 8.5,
            color: '#ffffff',
            fillColor: '#1e3a5f',
            margin: [4, 2, 4, 2]
          }
        ]
      ]
    },
    layout: 'noBorders',
    margin: [0, 8, 0, 4]
  };
}

function subtituloSecao(titulo) {
  return {
    text: titulo,
    bold: true,
    fontSize: 8.2,
    color: '#1e3a5f',
    margin: [0, 4, 0, 2]
  };
}

function celula(rotulo, valor, colSpan = 1) {
  const textoValor =
    valor !== undefined && valor !== null && String(valor).trim() !== ''
      ? String(valor)
      : '—';

  return {
    colSpan,
    stack: [
      { text: rotulo, fontSize: 6.8, bold: true, color: '#475569' },
      { text: textoValor, fontSize: 8, color: '#0f172a', margin: [0, 1, 0, 0] }
    ],
    margin: [2, 1.5, 2, 1.5]
  };
}

function tabelaCampos(linhas) {
  const body = linhas.map((linha) => {
    const linhaCompleta = [];
    linha.forEach((cell) => {
      linhaCompleta.push(cell);
      const span = cell.colSpan || 1;
      for (let i = 1; i < span; i++) {
        linhaCompleta.push({});
      }
    });
    while (linhaCompleta.length < 4) {
      linhaCompleta.push({ text: '' });
    }
    return linhaCompleta;
  });

  return {
    table: {
      widths: ['*', '*', '*', '*'],
      body
    },
    layout: {
      hLineWidth: () => 0.5,
      vLineWidth: () => 0.5,
      hLineColor: () => '#cbd5e1',
      vLineColor: () => '#cbd5e1'
    },
    margin: [0, 0, 0, 4]
  };
}

function tabelaDinamica(cabecalhos, widths, linhas) {
  const linhasValidas = linhas.filter((l) =>
    l.some((v) => v !== undefined && v !== null && String(v).trim() !== '')
  );

  const body = [
    cabecalhos.map((h) => ({
      text: h,
      bold: true,
      fontSize: 7.5,
      color: '#1e3a5f',
      fillColor: '#f1f5f9',
      margin: [2, 2, 2, 2]
    }))
  ];

  if (linhasValidas.length === 0) {
    const linhaVazia = [
      {
        text: 'Nenhum registro informado.',
        colSpan: cabecalhos.length,
        italics: true,
        fontSize: 7.5,
        color: '#64748b',
        margin: [2, 2, 2, 2]
      }
    ];
    for (let i = 1; i < cabecalhos.length; i++) linhaVazia.push({});
    body.push(linhaVazia);
  } else {
    linhasValidas.forEach((l) => {
      body.push(
        l.map((val) => ({
          text: val !== undefined && val !== null && String(val).trim() !== '' ? String(val) : '—',
          fontSize: 7.8,
          margin: [2, 2, 2, 2]
        }))
      );
    });
  }

  return {
    table: {
      headerRows: 1,
      widths,
      body
    },
    layout: {
      hLineWidth: () => 0.5,
      vLineWidth: () => 0.5,
      hLineColor: () => '#cbd5e1',
      vLineColor: () => '#cbd5e1'
    },
    margin: [0, 2, 0, 5]
  };
}

function blocoChecklist(titulo, itens) {
  const linhas = itens.map(([marcado, texto]) => ({
    text: `${marcado ? '[X]' : '[   ]'}  ${texto}`,
    fontSize: 7.6,
    color: marcado ? '#0f172a' : '#475569',
    bold: !!marcado,
    margin: [0, 1, 0, 1]
  }));

  return {
    table: {
      widths: ['*'],
      body: [
        [
          {
            stack: [
              { text: titulo, bold: true, fontSize: 7.8, color: '#1e3a5f', margin: [0, 0, 0, 2] },
              ...linhas
            ],
            fillColor: '#f8fafc',
            margin: [4, 3, 4, 3]
          }
        ]
      ]
    },
    layout: {
      hLineWidth: () => 0.5,
      vLineWidth: () => 0.5,
      hLineColor: () => '#cbd5e1',
      vLineColor: () => '#cbd5e1'
    },
    margin: [0, 2, 0, 5]
  };
}

function obterDocsMarcadosB1(b1) {
  const todos = [
    [b1.docTercRegistroItr, 'Terra de terceiros: Certidão de Registro Imobiliário + ITR da propriedade rural.'],
    [b1.docTercContrato, 'Terra de terceiros: Contrato de parceria, meação, arrendamento, comodato ou similar.'],
    [b1.docTercFunai, 'Certidão de Exercício de Atividade Rural / Seringueiro / Extrativista (FUNAI).'],
    [b1.docTercCertCasamento, 'Certidão de casamento com profissão rural.'],
    [b1.docTercCertNascFilho, 'Certidão de nascimento de filho (inteiro teor) com profissão rural.'],
    [b1.docTercCertNascIrmao, 'Certidão de nascimento de irmão mais novo (dif. mín. 8 anos) com profissão rural do pai.'],
    [b1.docTercEscritura, 'Escritura ou certidão de registro de imóvel com profissão rural do cliente ou pai.'],
    [b1.docTercTituloEleitor, 'Título eleitoral antigo e declaração eleitoral com profissão/endereço rural.'],
    [b1.docTercReservista, 'Certificado de reservista antigo com profissão ou endereço rural.'],
    [b1.docTercEscolar, 'Histórico escolar / ficha de matrícula + declaração da escola sobre residência rural.'],
    [b1.docTercSindicato, 'Documentos do sindicato ou associação rural (ficha, mensalidades, carteirinha).'],
    [b1.docTercPostoSaude, 'Ficha em posto de saúde (PSF) ou hospital com profissão ou endereço rural.'],
    [b1.docTercComercio, 'Ficha em estabelecimento comercial com profissão ou endereço rural.'],
    [b1.docTercProcesso, 'Qualificação rural em processo judicial ou inquérito policial.'],
    [b1.docTercCartaoProdutor, 'Cartão de produtor / Declaração de produtor.'],
    [b1.docTercPronaf, 'PRONAF ou empréstimo rural.'],
    [b1.docTercNotasFiscais, 'Notas fiscais de venda ou compra de produtos agrícolas.'],
    [b1.docTercGta, 'Guia de Trânsito Animal / Ficha Sanitária Animal.'],
    [b1.docTercCursos, 'Certificado de cursos da área rural.'],
    [b1.docTercDapEmater, 'Ficha Técnica e/ou DAP da EMATER.'],
    [b1.docTercProgramasGov, 'Comprovante de participação em programas governamentais rurais (ex.: cisternas).'],
    [b1.docTercAmbiental, 'Autorização ambiental (IBAMA / órgão ambiental).'],
    [b1.docTercSeguroSafra, 'Seguro Safra.'],
    [b1.docTercEnergiaRural, 'Comprovante de residência de energia rural.'],
    [b1.docTercJornal, 'Jornal / reportagem.'],
    [b1.docPropEscrituraItr, 'Terra própria: Escritura, ITR, CCIR, DIAC, DIAT, CAR, INCRA ou posse.'],
    [b1.docPropNotasFiscais, 'Terra própria: Notas fiscais de entrada e saída.'],
    [b1.docPropDescontoInss, 'Terra própria: Desconto do INSS pela venda da produção.'],
    [b1.docPropCooperativa, 'Terra própria: Relatório de entrega / ficha de inscrição na cooperativa.'],
    [b1.docPropCartaoProdutor, 'Terra própria: Cartão / Declaração de Produtor Rural.'],
    [b1.docPropDapEmater, 'Terra própria: Ficha Técnica e/ou DAP da EMATER.'],
    [b1.docPropProgramasGov, 'Terra própria: Programas governamentais para área rural.'],
    [b1.docPropPronaf, 'Terra própria: PRONAF ou empréstimo bancário rural.'],
    [b1.docPropImpostoRenda, 'Terra própria: Imposto de Renda com receita de comercialização rural.'],
    [b1.docPropLivroEmpregados, 'Terra própria: Livro de Registro de empregados.'],
    [b1.docPescRgp, 'Pescador artesanal: Carteira de pesca / RGP.'],
    [b1.docPescReap, 'Pescador artesanal: REAP - Relatório do Exercício da Atividade Pesqueira.'],
    [b1.docPescNotasPeixe, 'Pescador artesanal: Notas fiscais de venda do peixe.'],
    [b1.docPescColonia, 'Pescador artesanal: Documentos da colônia (inscrição / mensalidades).'],
    [b1.docPescSeguroDefeso, 'Pescador artesanal: Comprovante de seguro defeso.'],
    [b1.docPescCertidoes, 'Pescador artesanal: Certidão de casamento / nascimento com profissão de pescador.'],
    ...(b1.docPescadorOutros ? [[true, `Pescador artesanal (Outros): ${b1.docPescadorOutros}`]] : []),
    [b1.docFamConjuge, 'Provas em nome de familiares: Cônjuge.'],
    [b1.docFamCompanheiro, 'Provas em nome de familiares: Companheiro(a) (Ficha de União Estável).'],
    [b1.docFamFilho, 'Provas em nome de familiares: Filho.'],
    [b1.docFamPais, 'Provas em nome de familiares: Pais.'],
    [b1.docFamFalecido, 'Provas em nome de familiares: Familiar falecido (agendar 135 / obter CNIS).']
  ];

  const marcados = todos.filter(([flag]) => !!flag);
  return marcados.length > 0 ? marcados : [[false, 'Nenhum documento rural marcado na triagem.']];
}

async function enviarPdfFicha(ficha, res) {
  const geral = ficha?.dados?.geral || {};
  const b1 = ficha?.dados?.b1 || {};
  const b2 = ficha?.dados?.b2 || {};
  const b3 = ficha?.dados?.b3 || {};
  const b4 = ficha?.dados?.b4 || {};
  const b5 = ficha?.dados?.b5 || {};
  const b6 = ficha?.dados?.b6 || {};

  const mostrarB1 = !!(
    geral.aposIdadeRural ||
    geral.aposMista ||
    geral.auxIncapTempRural ||
    geral.pensaoMorteRural ||
    geral.salMaternidadeRural ||
    geral.enquadramentoRural ||
    geral.enquadramentoMisto ||
    geral.enquadramentoPescador ||
    b2.temTempoRuralSomar === 'Sim' ||
    b5.condSeguradoEspecial ||
    b6.seguradaEspecialMaternidade
  );
  const mostrarB2 = !!(geral.aposMista || geral.aposIdadeUrbana);
  const mostrarB3 = !!(geral.auxIncapTempRural || geral.auxIncapTempUrbano);
  const mostrarB4 = !!(geral.bpcIdoso || geral.bpcPcd);
  const mostrarB5 = !!(geral.pensaoMorteRural || geral.pensaoMorteUrbana);
  const mostrarB6 = !!(geral.salMaternidadeRural || geral.salMaternidadeUrbano);

  const content = [
    // Cabeçalho
    {
      table: {
        widths: ['*', 'auto'],
        body: [
          [
            {
              stack: [
                { text: 'ALMEIDA & CAMPOS', style: 'escritorioTitulo' },
                { text: 'ADVOCACIA ESPECIALIZADA', style: 'escritorioSubtitulo' },
                {
                  text: 'FICHA ÚNICA DE ENTREVISTA E TRIAGEM PREVIDENCIÁRIA',
                  style: 'documentoTitulo',
                  margin: [0, 4, 0, 0]
                }
              ],
              border: [false, false, false, true]
            },
            {
              stack: [
                { text: `Ficha Nº: #${ficha.codigo || '---'}`, style: 'metaInfo', alignment: 'right' },
                {
                  text: `Data: ${formatarData(ficha.dataCadastro)}`,
                  style: 'metaInfo',
                  alignment: 'right',
                  margin: [0, 2, 0, 0]
                }
              ],
              border: [false, false, false, true]
            }
          ]
        ]
      },
      layout: {
        hLineWidth: (i) => (i === 1 ? 1.5 : 0),
        hLineColor: () => '#1e3a5f',
        paddingBottom: () => 6
      },
      margin: [0, 0, 0, 8]
    },

    // PARTE A
    faixaSecao('PARTE A — DADOS GERAIS'),
    subtituloSecao('1. Identificação do Cliente'),
    tabelaCampos([
      [celula('Nome completo', ficha.nome, 3), celula('CPF', ficha.cpf, 1)],
      [
        celula('Data de nascimento', formatarData(ficha.dataNascimento)),
        celula('Idade', geral.idade),
        celula('Sexo', geral.sexo),
        celula('Estado civil', geral.estadoCivil)
      ],
      [
        celula('RG / Órgão emissor', geral.rg),
        celula('NIT / PIS', geral.nitPis),
        celula('Nome da mãe', geral.nomeMae, 2)
      ],
      [
        celula('Endereço', geral.endereco, 2),
        celula('Bairro / Povoado', geral.bairro),
        celula('Zona', geral.zona)
      ],
      [
        celula('Município / UF', geral.municipioUf, 2),
        celula('CEP', geral.cep),
        celula('Escolaridade', geral.escolaridade)
      ],
      [
        celula('Telefone / WhatsApp', ficha.contato),
        celula('Telefone para recado', geral.telefoneRecado),
        celula('E-mail', geral.email, 2)
      ],
      [
        celula('Profissão atual', geral.profissao, 2),
        celula('Senha do Meu INSS', geral.senhaMeuInss, 2)
      ]
    ]),

    subtituloSecao('2. Benefício Pretendido e Enquadramento'),
    tabelaCampos([
      [
        celula(
          '2.1. Benefício(s) pretendido(s)',
          juntarLista([
            listaMarcados(geral, [
              ['aposIdadeRural', 'Aposentadoria por idade rural'],
              ['aposMista', 'Aposentadoria mista (híbrida)'],
              ['aposIdadeUrbana', 'Aposentadoria por idade urbana'],
              ['auxIncapTempRural', 'Auxílio por incapacidade temporária - rural'],
              ['auxIncapTempUrbano', 'Auxílio por incapacidade temporária - urbano'],
              ['bpcIdoso', 'BPC/LOAS pessoa idosa'],
              ['bpcPcd', 'BPC/LOAS pessoa com deficiência'],
              ['pensaoMorteRural', 'Pensão por morte rural'],
              ['pensaoMorteUrbana', 'Pensão por morte urbana'],
              ['salMaternidadeRural', 'Salário-maternidade - rural'],
              ['salMaternidadeUrbano', 'Salário-maternidade - urbano']
            ]),
            geral.beneficioOutro ? `Outro: ${geral.beneficioOutro}` : ''
          ]),
          4
        )
      ],
      [
        celula(
          '2.2. Enquadramento do cliente (ou do instituidor, na pensão por morte)',
          listaMarcados(geral, [
            ['enquadramentoRural', 'Rural - segurado especial'],
            ['enquadramentoUrbano', 'Urbano'],
            ['enquadramentoMisto', 'Misto (rural + urbano)'],
            ['enquadramentoPescador', 'Pescador artesanal']
          ]),
          4
        )
      ]
    ]),

    subtituloSecao('3. Benefícios Recebidos (Atuais ou Anteriores) e Documentos Básicos'),
    tabelaCampos([
      [
        celula('3.1. Recebe ou já recebeu benefício do INSS / outro regime?', geral.recebeuBeneficio, 1),
        celula(
          'Benefícios marcados',
          geral.recebeuBeneficio === 'Sim'
            ? juntarLista([
                listaMarcados(geral, [
                  ['recAposIdadeRural', 'Apos. idade rural'],
                  ['recAuxIncapTempRural', 'Aux. incap. temp. rural'],
                  ['recAposIncapPermRural', 'Apos. incap. perm. rural'],
                  ['recAuxAcidenteRural', 'Auxílio-acidente rural'],
                  ['recPensaoMorteRural', 'Pensão morte rural'],
                  ['recSeguroDefeso', 'Seguro defeso'],
                  ['recSalMaternidadeRural', 'Sal.-maternidade rural'],
                  ['recAposIdadeUrbana', 'Apos. idade urbana'],
                  ['recAposTempoContrib', 'Apos. tempo contribuição'],
                  ['recAuxIncapTempUrbano', 'Aux. incap. temp. urbano'],
                  ['recAposIncapPermUrbana', 'Apos. incap. perm. urbano'],
                  ['recAuxAcidenteUrbano', 'Auxílio-acidente urbano'],
                  ['recPensaoMorteUrbana', 'Pensão morte urbana'],
                  ['recSalMaternidadeUrbano', 'Sal.-maternidade urbano'],
                  ['recOutroRegimeRpps', 'Outro regime (RPPS)'],
                  ['recBpcIdoso', 'BPC/LOAS idoso'],
                  ['recBpcPcd', 'BPC/LOAS PCD']
                ]),
                geral.recBeneficioOutro ? `Outro: ${geral.recBeneficioOutro}` : ''
              ])
            : 'Não se aplica',
          3
        )
      ]
    ])
  ];

  if (geral.recebeuBeneficio === 'Sim') {
    content.push(
      tabelaDinamica(
        ['Benefício', 'NB', 'Período', 'Valor (R$)'],
        ['*', 110, 130, 95],
        (geral.beneficiosRecebidosLista || []).map((item) => [
          item.beneficio,
          item.nb,
          item.periodo,
          item.valor
        ])
      )
    );
  }

  content.push(
    blocoChecklist('Documentos Básicos (Conferência / Solicitação)', [
      [geral.docIdentidadeCpf, 'Identidade e CPF'],
      [geral.docComprovanteResidencia, 'Comprovante de residência'],
      [geral.docCertidaoNascCasamento, 'Certidão de nascimento / casamento'],
      [geral.docCtps, 'CTPS'],
      [geral.docCnis, 'CNIS'],
      [geral.docSenhaMeuInss, 'Senha do Meu INSS'],
      [geral.docCopiaPa, 'Cópia do PA (se houve indeferimento)'],
      [geral.docMedica, 'Documentação médica (se aplicável)'],
      ...(geral.recebeuBeneficio === 'Sim'
        ? [[geral.docCartaConcessaoPa, 'Carta de concessão / extrato do benefício; cópia do PA (Meu INSS)']]
        : [])
    ])
  );

  // MÓDULO B1
  if (mostrarB1) {
    content.push(
      faixaSecao('MÓDULO B1 — ATIVIDADE RURAL, HÍBRIDA E SEGURADO ESPECIAL'),
      tabelaCampos([
        [
          celula('B1.1. Reside em', b1.resideMeio),
          celula('Município de residência', b1.municipioResidencia),
          celula('B1.2. Trabalha atualmente no rural?', b1.trabalhaAtualmenteRural),
          celula('B1.4. Município(s) do(s) imóvel(is)', b1.municipioImoveisRurais)
        ],
        [celula('B1.3. Período que trabalhou no meio rural (linhas gerais)', b1.periodoRuralGeral, 4)],
        [
          celula(
            'B1.5. Condição de trabalho',
            juntarLista([
              listaMarcados(b1, [
                ['condProprietario', 'Proprietário'],
                ['condAssentado', 'Assentado'],
                ['condPosseiro', 'Posseiro'],
                ['condMeeiro', 'Meeiro'],
                ['condParceiro', 'Parceiro'],
                ['condArrendatario', 'Arrendatário'],
                ['condComodatario', 'Comodatário'],
                ['condTerceirosDiarista', 'Para terceiros / diarista'],
                ['condPescador', 'Pescador artesanal']
              ]),
              b1.condicaoOutro ? `Outro: ${b1.condicaoOutro}` : ''
            ]),
            4
          )
        ],
        [
          celula('Terra Própria — Tamanho (ha)', b1.tamanhoPropriedadeHa),
          celula(
            'Possuiu empregados?',
            b1.possuiuEmpregados === 'Sim'
              ? `Sim (${b1.periodoEmpregados || 'período não informado'})`
              : b1.possuiuEmpregados
          ),
          celula('Terra Terceiros — Contrato escrito?', b1.temContratoEscrito),
          celula('Consegue registro "da terra"?', b1.consegueRegistroTerra)
        ],
        [
          celula(
            'Grupo familiar que trabalha(ou) junto',
            listaMarcados(b1, [
              ['famTrabConjuge', 'Cônjuge'],
              ['famTrabCompanheiro', 'Companheiro(a)'],
              ['famTrabPais', 'Pais'],
              ['famTrabFilhos', 'Filhos'],
              ['famTrabIrmaos', 'Irmãos']
            ]),
            2
          ),
          celula(
            'Familiar aposentou com tempo rural?',
            b1.familiarAposentouRural === 'Sim'
              ? juntarLista([
                  'Sim',
                  listaMarcados(b1, [
                    ['famAposConjuge', 'Cônjuge'],
                    ['famAposCompanheiro', 'Companheiro(a)'],
                    ['famAposPais', 'Pais'],
                    ['famAposFilhos', 'Filhos'],
                    ['famAposIrmaos', 'Irmãos'],
                    ['famAposFalecido', 'Falecido']
                  ]),
                  b1.famAposNome ? `Nome: ${b1.famAposNome}` : ''
                ])
              : b1.familiarAposentouRural,
            2
          )
        ],
        [
          celula(
            'Atividades rurais exploradas',
            juntarLista([
              listaMarcados(b1, [
                ['ativLeiteira', 'Leiteira'],
                ['ativGadoCorte', 'Gado de corte'],
                ['ativCafe', 'Café'],
                ['ativMilho', 'Milho'],
                ['ativArroz', 'Arroz'],
                ['ativFeijao', 'Feijão'],
                ['ativMandioca', 'Mandioca'],
                ['ativHortalicas', 'Hortaliças'],
                ['ativPesca', 'Pesca']
              ]),
              b1.atividadesOutras ? `Outros: ${b1.atividadesOutras}` : ''
            ]),
            3
          ),
          celula(
            'Comercializa(va) produção?',
            b1.comercializaProducao === 'Sim'
              ? `Sim (${b1.comercializaComQuem || 'comprador não informado'})`
              : b1.comercializaProducao
          )
        ]
      ]),
      subtituloSecao('Fazendeiros e Fazendas Onde Trabalhou'),
      tabelaDinamica(
        ['Fazendeiro / Proprietário', 'Fazenda', 'Município', 'Período', 'Condição'],
        ['*', '*', 95, 95, 90],
        (b1.fazendasLista || []).map((f) => [
          f.fazendeiro,
          f.fazenda,
          f.municipio,
          f.periodo,
          f.condicao
        ])
      ),
      blocoChecklist('Documentos Rurais Marcados / Solicitados (B1)', obterDocsMarcadosB1(b1))
    );
  }

  // MÓDULO B2
  if (mostrarB2) {
    content.push(
      faixaSecao('MÓDULO B2 — APOSENTADORIA URBANA, HÍBRIDA E PLANEJAMENTO'),
      tabelaCampos([
        [
          celula('B2.1. Tempo total estimado', b2.tempoTotalEstimado),
          celula('B2.3. Contribuições CI / MEI / Facultativo', b2.contribuicoesIndividuais, 3)
        ],
        [
          celula(
            'B2.4. Exposição a agentes nocivos',
            b2.expostoAgentesNocivos === 'Sim'
              ? `Sim — ${b2.agentesNocivosOndeQuando || ''}`
              : b2.expostoAgentesNocivos,
            2
          ),
          celula(
            'B2.5. Serviço militar / CTC',
            listaMarcados(b2, [
              ['servicoMilitar', 'Serviço militar'],
              ['regimeProprioCtc', 'Regime próprio (CTC)'],
              ['semServicoMilitarOuRpps', 'Não']
            ])
          ),
          celula('B2.6. Tempo rural a somar (B1)?', b2.temTempoRuralSomar)
        ]
      ]),
      subtituloSecao('B2.2. Vínculos com Carteira Assinada'),
      tabelaDinamica(
        ['Empregador', 'Função', 'Admissão', 'Saída', 'Consta no CNIS?'],
        ['*', 130, 80, 80, 85],
        (b2.vinculosLista || []).map((v) => [
          v.empregador,
          v.funcao,
          formatarData(v.admissao),
          formatarData(v.saida),
          v.constaCnis
        ])
      ),
      blocoChecklist('Documentos a Solicitar (B2)', [
        [b2.docUrbCtpsCnis, 'CTPS (todas) e CNIS com vínculos e remunerações.'],
        [b2.docUrbCarnesGpsDas, 'Carnês / GPS / DAS-MEI.'],
        [b2.docUrbPppLtcat, 'PPP e LTCAT das atividades com exposição a agentes nocivos.'],
        [b2.docUrbReservista, 'Certificado de reservista / certidão de tempo militar.'],
        [b2.docUrbCtc, 'Certidão de Tempo de Contribuição (CTC) do regime próprio.'],
        [b2.encaminharPlanejamento, 'Encaminhar à ficha de planejamento previdenciário / Advogado para cálculo.']
      ])
    );
  }

  // MÓDULO B3
  if (mostrarB3) {
    content.push(
      faixaSecao('MÓDULO B3 — BENEFÍCIOS POR INCAPACIDADE E MAJORAÇÃO DE 25%'),
      tabelaCampos([
        [
          celula('B3.1. Problema de saúde', b3.problemaSaude, 2),
          celula(
            'Origem',
            listaMarcados(b3, [
              ['origemNatural', 'Natural'],
              ['origemProfissional', 'Profissional / do trabalho'],
              ['origemAcidenteTrabalho', 'Acidente de trabalho'],
              ['origemAcidenteQualquer', 'Acidente de qualquer natureza']
            ]),
            2
          )
        ],
        [
          celula('B3.2. DII (Desde quando)', b3.dataInicioIncapacidade),
          celula('B3.3. Atividade habitual', b3.atividadeHabitual, 3)
        ],
        [celula('B3.4. Limitações na atividade habitual', b3.limitacoesAtividade, 4)],
        [
          celula('B3.5. Tratamento médico (qual, onde, desde quando)', b3.tratamentoMedico, 2),
          celula('B3.6. Documentação médica que possui', b3.documentacaoMedica, 2)
        ],
        [
          celula(
            'B3.7. Fez perícia no INSS?',
            b3.fezPericiaInss === 'Sim' ? `Sim (${b3.periciaQuantasQuando || ''})` : b3.fezPericiaInss,
            2
          ),
          celula(
            'B3.8. Histórico',
            juntarLista([
              listaMarcados(b3, [
                ['recebeuPeriodoIncap', 'Recebeu período'],
                ['tevePericiaNegada', 'Perícia negada']
              ]),
              b3.periodosRecebidosIncap ? `Períodos: ${b3.periodosRecebidosIncap}` : ''
            ]),
            2
          )
        ],
        [
          celula('B3.9. Nova perícia após benefício judicial', b3.novaPericiaJustica, 3),
          celula('B3.10. Majoração 25% (dependência terceiros)', b3.majoracao25Dependencia)
        ]
      ]),
      blocoChecklist('Documentos a Solicitar (B3)', [
        [b3.docIncapLaudos, 'Laudos, receituários, exames, comprovantes de cirurgia/internação de especialista.'],
        [b3.docIncapCat, 'Acidente de trabalho ou qualquer natureza: CAT e comprovantes do acidente.'],
        [b3.docIncapAtestmed, 'Atestado para Atestmed (nome, nascimento, emissão recente, descrição clínica e CID).']
      ])
    );
  }

  // MÓDULO B4
  if (mostrarB4) {
    content.push(
      faixaSecao('MÓDULO B4 — BPC/LOAS (PESSOA IDOSA OU COM DEFICIÊNCIA)'),
      tabelaCampos([
        [
          celula(
            'B4.1. CadÚnico',
            juntarLista([b4.possuiCadUnico, b4.statusCadUnico, b4.quandoCadUnico ? `Em: ${b4.quandoCadUnico}` : '']),
            2
          ),
          celula('B4.2. Condição de moradia', b4.condicaoMoradia),
          celula('B4.4. Estrangeiro?', b4.estrangeiro)
        ],
        [
          celula(
            'B4.3. Com quem reside',
            juntarLista([
              listaMarcados(b4, [
                ['resSozinho', 'Sozinho'],
                ['resConjuge', 'Cônjuge'],
                ['resCompanheiro', 'Companheiro(a)'],
                ['resFilhos', 'Filho(s)'],
                ['resEnteados', 'Enteado(s)'],
                ['resPai', 'Pai'],
                ['resMae', 'Mãe'],
                ['resIrmaos', 'Irmão(s)'],
                ['resPadrasto', 'Padrasto'],
                ['resMadrasta', 'Madrasta'],
                ['resMenorTutela', 'Menor sob tutela'],
                ['resMenorGuarda', 'Menor sob guarda'],
                ['resNeto', 'Neto'],
                ['resSobrinho', 'Sobrinho'],
                ['resTio', 'Tio'],
                ['resGenroNora', 'Genro/nora'],
                ['resCunhado', 'Cunhado']
              ]),
              b4.resOutro ? `Outro: ${b4.resOutroDescricao || ''}` : ''
            ]),
            4
          )
        ],
        [
          celula(
            'B4.5. Gastos não fornecidos pelo SUS',
            b4.usaItensNaoSus === 'Sim'
              ? juntarLista([
                  'Sim',
                  listaMarcados(b4, [
                    ['itemSusMedicamentos', 'Medicamentos'],
                    ['itemSusFraldas', 'Fraldas'],
                    ['itemSusTratamento', 'Tratamento médico'],
                    ['itemSusAlimentacao', 'Alimentação especial']
                  ])
                ])
              : b4.usaItensNaoSus,
            4
          )
        ],
        [
          celula('B4.6. Tipo de deficiência e desde quando (PCD)', b4.tipoDeficiencia, 2),
          celula('B4.7. Limitações causadas pela deficiência', b4.limitacoesDeficiencia, 2)
        ]
      ]),
      subtituloSecao('Renda dos Membros que Residem com o Cliente'),
      tabelaDinamica(
        ['Nome', 'Parentesco', 'Idade', 'Estado Civil / União', 'Fonte de Renda', 'Renda (R$)'],
        ['*', 80, 40, 100, 100, 75],
        (b4.grupoFamiliarLista || []).map((m) => [
          m.nome,
          m.parentesco,
          m.idade,
          m.estadoCivil,
          m.fonteRenda,
          m.renda
        ])
      ),
      blocoChecklist('Documentos a Solicitar (B4)', [
        [b4.docFolhaResumoCadUnico, 'Folha resumo do CadÚnico atualizada nos últimos 2 anos (Meu CadÚnico ou CRAS).'],
        [b4.docBpcComprovanteResidencia, 'Comprovante de residência.'],
        [b4.docSusNegativa, 'Declaração de que o item não é fornecido pelo SUS.'],
        [b4.docSusRelatorioMedico, 'Relatório médico mencionando uso ou tratamento contínuo.'],
        [b4.docSusNotasFiscais, 'Notas fiscais mensais dos últimos 12 meses (se necessário).'],
        [b4.docPcdMedica, 'Documentação médica (LOAS PCD).'],
        [b4.docPcdOutrosProfissionais, 'Documentação de outros profissionais (fisioterapeuta, psicólogo, fonoaudiólogo etc.).'],
        [b4.docPcdApae, 'Declaração da APAE (se houver).'],
        [b4.docPcdRelatorioMedico, 'Relatório médico (LOAS PCD).']
      ])
    );
  }

  // MÓDULO B5
  if (mostrarB5) {
    content.push(
      faixaSecao('MÓDULO B5 — PENSÃO POR MORTE'),
      tabelaCampos([
        [
          celula('Nome do falecido', b5.nomeFalecido, 2),
          celula('CPF do falecido', b5.cpfFalecido),
          celula('Data do óbito', formatarData(b5.dataObito))
        ],
        [
          celula('NB benefício que recebia', b5.nbBeneficioFalecido),
          celula('B5.1. Causa da morte', b5.causaMorte),
          celula('B5.2. Parentesco / Dependente', b5.parentescoDependente, 2)
        ],
        [
          celula(
            'B5.3. Outros dependentes',
            b5.tinhaOutrosDependentes === 'Sim'
              ? juntarLista([
                  'Sim',
                  listaMarcados(b5, [
                    ['outDepFilhoMenor', 'Filho menor'],
                    ['outDepFilhoMaiorInv', 'Filho maior inválido'],
                    ['outDepConjuge', 'Cônjuge'],
                    ['outDepCompanheiro', 'Companheiro(a)'],
                    ['outDepExDivorciado', 'Ex-cônjuge divorciado'],
                    ['outDepExSeparadoFato', 'Ex-cônjuge separado fato'],
                    ['outDepMenorTutelado', 'Menor tutelado'],
                    ['outDepMenorGuarda', 'Menor sob guarda'],
                    ['outDepEnteado', 'Enteado'],
                    ['outDepPai', 'Pai'],
                    ['outDepMae', 'Mãe'],
                    ['outDepIrmaoMenor', 'Irmão menor'],
                    ['outDepIrmaoMaiorInv', 'Irmão maior inválido']
                  ]),
                  b5.outrosDependentesNomes ? `Nomes: ${b5.outrosDependentesNomes}` : ''
                ])
              : b5.tinhaOutrosDependentes,
            4
          )
        ],
        [
          celula(
            'B5.4. Condição do falecido antes do óbito',
            juntarLista([
              b5.condAposentadoBeneficio ? `Aposentado/benefício (${b5.condAposentadoQual || ''})` : '',
              b5.condRecebiaLoas ? `Recebia LOAS (rural antes: ${b5.loasRuralAntes || '---'})` : '',
              b5.condEmpregadoCtps ? 'Empregado com CTPS' : '',
              b5.condEmpregadoSemCtps ? `Empregado sem CTPS (${b5.condEmpregadoSemCtpsTempo || ''})` : '',
              b5.condDesempregado ? `Desempregado (seguro-desemprego: ${b5.desempregadoSeguro || '---'})` : '',
              b5.condContribuinteInd ? 'Contribuinte individual / MEI / facultativo / empresário' : '',
              b5.condSeguradoEspecial ? 'Segurado especial (rural) -> B1 e C1' : '',
              b5.condProfissionalLiberal ? `Profissional liberal/PJ (${b5.condProfissionalLiberalTempo || ''})` : '',
              b5.condInformal ? `Informal (${b5.condInformalTempo || ''})` : '',
              b5.condOutroCheck ? `Outro: ${b5.condOutroTexto || ''}` : ''
            ]),
            4
          )
        ],
        [
          celula(
            'B5.5. Cônjuge/Comp. — Deficiência',
            listaMarcados(b5, [
              ['conjDefNao', 'Não'],
              ['conjDefIntelectual', 'Intelectual'],
              ['conjDefMental', 'Mental'],
              ['conjDefFisica', 'Física'],
              ['conjDefSensorial', 'Sensorial']
            ]),
            2
          ),
          celula(
            'B5.6. Invalidez',
            b5.conjInvalidez === 'Sim' ? `Sim (${b5.conjInvalidezQual || ''})` : b5.conjInvalidez
          ),
          celula('B5.7. Benefício incapacidade INSS', b5.conjBenefIncap)
        ]
      ]),
      blocoChecklist('Documentos a Solicitar (B5)', [
        [b5.docPenObitoRgCpf, 'Certidão de óbito, identidade e CPF do falecido.'],
        [b5.docPenCtpsCarta, 'CTPS do falecido; carta de concessão ou cartão do benefício, se recebia.'],
        [b5.docPenDesempregado, 'Desempregado: comprovante do seguro-desemprego / inscrição no SINE.'],
        [b5.docPenSemCarteiraAutonomo, 'Empregado sem carteira ou autônomo PJ: recibos, depósitos, contrato, rescisão, NF, RPA, IR.'],
        [b5.docPenAcidente, 'Acidente: boletim de ocorrência, documentação médica ou documento do acidente.'],
        [b5.docPenDoencaProf, 'Doença profissional/trabalho: relatório médico da doença que originou o óbito.'],
        [b5.docPenMedicaPerdaQualidade, 'Documentação médica para situar a perda da qualidade de segurado.'],
        [b5.docPenLoasRural, 'LOAS precedido de trabalho rural: provas rurais do período anterior ao LOAS (C1).'],
        [b5.docConjDeficienciaInvalidez, 'Havendo deficiência ou invalidez do cônjuge/companheiro(a): documentação médica.']
      ])
    );
  }

  // MÓDULO B6
  if (mostrarB6) {
    content.push(
      faixaSecao('MÓDULO B6 — SALÁRIO-MATERNIDADE'),
      tabelaCampos([
        [
          celula('B6.1. Fato gerador', b6.fatoGerador, 2),
          celula('Data provável do parto', formatarData(b6.dataProvavelParto)),
          celula('Data do fato gerador', formatarData(b6.dataFatoGerador))
        ],
        [
          celula(
            'Enquadramento especial',
            b6.seguradaEspecialMaternidade
              ? 'Segurada especial: B1 e C1 (7,5 anos anteriores à data presumida da gravidez).'
              : 'Não marcado',
            4
          )
        ]
      ]),
      blocoChecklist('Documentos a Solicitar (B6)', [
        [b6.docMatParto, 'Parto: certidão de nascimento; ou laudo médico (nos 28 dias anteriores ao parto).'],
        [b6.docMatAdocao, 'Adoção: termo de adoção, certidão de nascimento averbada ou sentença judicial.'],
        [b6.docMatAborto, 'Aborto não criminoso: atestado médico discriminando o aborto (estupro ou risco de vida).'],
        [b6.docMatNatimorto, 'Natimorto: certidão de óbito de natimorto.'],
        [b6.docMatEmpregadaCtps, 'Empregada: CTPS.']
      ])
    );
  }

  // Assinaturas
  content.push({
    margin: [0, 22, 0, 0],
    columns: [
      {
        width: '*',
        stack: [
          { text: '______________________________________________', alignment: 'center', fontSize: 9 },
          { text: ficha.nome || 'Assinatura do(a) Cliente', alignment: 'center', fontSize: 8, color: '#334155', margin: [0, 2, 0, 0] }
        ]
      },
      {
        width: '*',
        stack: [
          { text: '______________________________________________', alignment: 'center', fontSize: 9 },
          { text: 'Responsável pelo Atendimento / Triagem', alignment: 'center', fontSize: 8, color: '#334155', margin: [0, 2, 0, 0] }
        ]
      }
    ]
  });

  const docDefinition = {
    pageSize: 'A4',
    pageMargins: [28, 28, 28, 34],
    content,
    footer: (currentPage, pageCount) => ({
      text: `Ficha de Triagem Previdenciária — Página ${currentPage} de ${pageCount}`,
      alignment: 'right',
      fontSize: 7.5,
      color: '#64748b',
      margin: [0, 8, 28, 0]
    }),
    styles: {
      escritorioTitulo: { fontSize: 13, bold: true, color: '#1e3a5f' },
      escritorioSubtitulo: { fontSize: 7.5, bold: true, color: '#64748b', characterSpacing: 1 },
      documentoTitulo: { fontSize: 10, bold: true, color: '#0f172a' },
      metaInfo: { fontSize: 8.5, bold: true, color: '#1e3a5f' }
    },
    defaultStyle: {
      font: 'Roboto',
      fontSize: 8.2,
      color: '#0f172a'
    }
  };

  const buffer = await pdfmake.createPdf(docDefinition).getBuffer();

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename=ficha_triagem_${ficha.codigo || ficha.id}.pdf`);
  res.send(buffer);
}

module.exports = { enviarPdfFicha };