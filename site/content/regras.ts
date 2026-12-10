import type { SetorId } from '@/lib/setores';

// Base de regras por setor. Para editar: mude o texto aqui, faça commit e a Vercel publica sozinha.
// Locação: mesmas regras usadas pelo assistente do WhatsApp (prompts/assistente-locacao.md).
// Mantenha os dois iguais quando alguma regra mudar.

export type Item = { titulo?: string; texto: string };
export type Secao = { titulo: string; itens: Item[] };
export type Regras = { atualizadoEm?: string; aviso?: string; secoes: Secao[] };

const PREENCHER: Regras = {
  aviso: 'Ainda não preenchido. Peça à coordenação do setor para enviar as regras e atualize o arquivo site/content/regras.ts.',
  secoes: [
    { titulo: 'Processos do setor', itens: [{ texto: 'A preencher.' }] },
    { titulo: 'Documentos exigidos', itens: [{ texto: 'A preencher.' }] },
    { titulo: 'Prazos e responsáveis', itens: [{ texto: 'A preencher.' }] }
  ]
};

export const REGRAS: Record<SetorId, Regras> = {
  locacao: {
    atualizadoEm: '10/12/2026',
    aviso: 'Regras gerais. Valores, índice, multa e garantia de cada cliente dependem do contrato e do imóvel.',
    secoes: [
      {
        titulo: 'Prazos e rescisão',
        itens: [
          { titulo: 'Residencial', texto: 'Prazo padrão de 30 meses (Lei do Inquilinato). Quem sai antes do fim paga a multa do contrato, proporcional ao tempo que falta (art. 4º). A isenção após o 12º mês, com aviso prévio de 30 dias, só vale se estiver no contrato. Pela lei, fica isento quem for transferido pelo empregador para outra cidade, avisando com 30 dias de antecedência.' },
          { titulo: 'Comercial', texto: 'Prazo negociável (normalmente 12, 24 ou 36 meses), sem isenção automática de multa antes do fim, salvo negociação no contrato.' }
        ]
      },
      {
        titulo: 'Garantias',
        itens: [
          { titulo: 'Seguro fiança', texto: 'A opção mais ágil. Substitui o fiador mediante taxa mensal ou anual paga à seguradora, calculada sobre aluguel + encargos e após análise do CPF. Não exige imóvel de terceiros e a aprovação é rápida.' },
          { titulo: 'Outras opções', texto: 'Se o imóvel aceitar: fiador com imóvel quitado e registrado na região; título de capitalização ou caução em dinheiro (no máximo 3 aluguéis, limite do art. 38; depositada em poupança e devolvida com o rendimento no final, se não houver pendências).' },
          { titulo: 'Uma só garantia', texto: 'A lei proíbe exigir mais de uma garantia no mesmo contrato (art. 37). Ex.: não pode pedir fiador e seguro fiança juntos.' },
          { texto: 'A garantia aceita depende sempre da autorização do proprietário de cada imóvel.' }
        ]
      },
      {
        titulo: 'Documentos para cadastro',
        itens: [
          { titulo: 'Requisito', texto: 'Renda líquida comprovada de pelo menos 3 vezes o valor total da locação (aluguel + condomínio + IPTU). Pode somar a renda de quem vai morar junto.' },
          { titulo: 'Pessoa física', texto: 'RG ou CNH, CPF, comprovante de estado civil, comprovante de residência atual e comprovantes de renda: 3 últimos holerites (CLT) ou extrato bancário dos últimos 3 meses + declaração de IR completa com recibo (autônomos e empresários).' },
          { titulo: 'Pessoa jurídica', texto: 'Contrato social e alterações, cartão CNPJ, balancete ou faturamento recente e documentos pessoais dos sócios.' }
        ]
      },
      {
        titulo: 'Vistoria',
        itens: [
          { titulo: 'Entrada', texto: 'Feita antes da entrega das chaves, com fotos e descrição de cada cômodo, pintura, elétrica e hidráulica. O inquilino tem um prazo (geralmente 5 a 7 dias úteis) para apontar algo que não esteja no laudo.' },
          { titulo: 'Saída', texto: 'O imóvel deve ser devolvido como consta na vistoria de entrada (pintura, limpeza e funcionamento dos itens), descontado apenas o desgaste natural do uso.' }
        ]
      },
      {
        titulo: 'Manutenção e reparos',
        itens: [
          { titulo: 'Proprietário (estrutural)', texto: 'Problemas anteriores à locação ou estruturais: vazamento na tubulação dentro da parede, infiltração de telhado ou fachada, rede elétrica estrutural, troca de caixa d’água.' },
          { titulo: 'Inquilino (uso e conservação)', texto: 'Manutenção do dia a dia: lâmpadas, resistência de chuveiro, torneiras e sifões, desentupimento interno, fechaduras e pintura.' },
          { titulo: 'Regra de ouro', texto: 'Reparo estrutural deve ser comunicado à imobiliária antes de ser feito, para aprovação do orçamento e autorização de abatimento.' },
          { titulo: 'Risco', texto: 'Cheiro de gás, fio faiscando, curto ou vazamento forte: orientar a fechar o registro, desligar o disjuntor e, se houver perigo, ligar para os Bombeiros (193). Tratar como urgente.' }
        ]
      },
      {
        titulo: 'Boleto e pagamentos',
        itens: [
          { texto: 'O boleto mensal inclui aluguel e encargos (IPTU, condomínio e seguro incêndio, quando administrados pela imobiliária).' },
          { texto: 'A 2ª via é enviada pelo setor administrativo, após confirmar nome completo ou CPF do titular.' },
          { texto: 'Pagamento após o vencimento tem multa contratual (geralmente 10%) mais juros e correção.' }
        ]
      },
      {
        titulo: 'Reajuste anual',
        itens: [
          { texto: 'O aluguel é reajustado a cada 12 meses, no mês de aniversário do contrato.' },
          { texto: 'O índice é o previsto no contrato (normalmente IPCA ou IGP-M), aplicando apenas variações positivas.' }
        ]
      },
      {
        titulo: 'Renovação',
        itens: [
          { titulo: 'Residencial', texto: 'Ao final dos 30 meses, se ninguém manifestar desinteresse, o contrato segue por prazo indeterminado com as mesmas cláusulas e reajustes. Para novo prazo determinado, faz-se aditivo ou novo contrato (podendo exigir atualizar a garantia).' },
          { titulo: 'Comercial', texto: 'Negociar com antecedência (no mínimo 6 meses antes do vencimento nos contratos com direito à ação renovatória) para alinhar valores e prazos.' }
        ]
      },
      {
        titulo: 'O que o assistente do WhatsApp faz',
        itens: [
          { texto: 'Responde dúvidas com estas regras, entende áudio e foto, e registra um pedido quando o cliente pede 2ª via, manutenção, rescisão, quer alugar ou quer falar com uma pessoa.' },
          { texto: 'Ele não consulta imóveis, não agenda visitas, não emite boletos e não promete prazos, aprovação ou desconto. Esses pedidos chegam na aba Pedidos para a equipe continuar a conversa.' }
        ]
      }
    ]
  },
  vendas: {
    atualizadoEm: '10/12/2026',
    aviso: 'Regras gerais de mercado e da legislação (Lei 6.530/78, Código de Ética do COFECI e Código Civil). Percentual de comissão, descontos e exceções seguem a política interna da Essense: na dúvida, confirme com a coordenação.',
    secoes: [
      {
        titulo: 'Captação do imóvel',
        itens: [
          { titulo: 'Autorização por escrito', texto: 'Só anunciar com autorização de venda assinada pelo(s) proprietário(s) — incluindo o cônjuge, quando casado(s). Ela define preço, comissão, prazo de validade e se é com ou sem exclusividade.' },
          { titulo: 'Conferir antes de anunciar', texto: 'Matrícula atualizada em nome de quem está vendendo, IPTU do ano, débitos de condomínio, se há financiamento/alienação, penhora ou inventário em aberto, e se a área construída está averbada (habite-se).' },
          { titulo: 'Preço', texto: 'Sugerir valor com base em comparativos da região (vendas recentes e anúncios parecidos). Registrar na ficha o valor pedido e o mínimo aceito pelo proprietário.' },
          { titulo: 'Material', texto: 'Fotos boas, metragem, vagas, condomínio e IPTU corretos. Endereço exato só para cliente qualificado.' }
        ]
      },
      {
        titulo: 'Anúncios',
        itens: [
          { texto: 'Todo anúncio (portal, redes sociais, placa, panfleto) deve trazer o CRECI da imobiliária — CRECI-SP J-31282 — em destaque (Resolução COFECI 1.065/2007).' },
          { texto: 'Imóvel em loteamento ou condomínio novo: informar o número do registro do loteamento ou da incorporação (Lei 6.530/78, art. 20).' },
          { texto: 'Nada de “preço a partir de” enganoso, fotos de outro imóvel ou promessa de aprovação de crédito.' }
        ]
      },
      {
        titulo: 'Visitas',
        itens: [
          { titulo: 'Agendar', texto: 'Confirmar dia, horário, endereço e documento de quem vai visitar. Confirmar de novo no dia da visita.' },
          { titulo: 'Ficha de visita', texto: 'Sempre colher a ficha de visita assinada (nome, CPF, data e imóvel). É a prova de que a Essense apresentou o imóvel e protege a comissão se o negócio for fechado depois, direto entre as partes.' },
          { titulo: 'Segurança', texto: 'Não deixar o visitante sozinho no imóvel e não entregar chaves sem autorização do proprietário.' }
        ]
      },
      {
        titulo: 'Proposta e sinal',
        itens: [
          { titulo: 'Sempre por escrito', texto: 'Proposta com preço, forma de pagamento (à vista, financiamento, FGTS, permuta), valor do sinal, prazo para resposta e prazo de entrega das chaves. Toda contraproposta também por escrito.' },
          { titulo: 'Sinal (arras)', texto: 'Pelo Código Civil (arts. 417 a 420), se quem pagou o sinal desistir, perde o sinal; se quem recebeu desistir, devolve em dobro. Deixar claro no documento se o sinal é confirmatório ou se há direito de arrependimento.' },
          { titulo: 'Onde pagar', texto: 'Sinal pago por transferência para a conta do vendedor (ou conforme o contrato), nunca em espécie sem recibo. Sempre emitir recibo.' }
        ]
      },
      {
        titulo: 'Documentos do vendedor',
        itens: [
          { titulo: 'Imóvel', texto: 'Matrícula atualizada com certidão de ônus reais (validade de 30 dias), IPTU / certidão negativa de débitos municipais, declaração de quitação do condomínio e habite-se, quando houver.' },
          { titulo: 'Pessoa física', texto: 'RG e CPF, certidão de casamento ou nascimento atualizada (e pacto antenupcial, se houver), comprovante de residência. Por cautela: certidões da Justiça Federal, Estadual e do Trabalho e Certidão Negativa da Receita Federal.' },
          { titulo: 'Pessoa jurídica', texto: 'Contrato social e última alteração, cartão CNPJ, certidões negativas da empresa e documentos dos sócios que vão assinar.' },
          { texto: 'Desde a Lei 14.382/2022 o que vale contra o comprador é o que está na matrícula — mesmo assim, conferir certidões evita surpresas e é boa prática.' }
        ]
      },
      {
        titulo: 'Documentos do comprador',
        itens: [
          { titulo: 'Pessoa física', texto: 'RG e CPF, certidão de estado civil (e do cônjuge), comprovante de residência e, se for financiar, comprovantes de renda e extrato do FGTS (ver aba Financiamento).' },
          { titulo: 'Pessoa jurídica', texto: 'Contrato social, cartão CNPJ e documentos dos sócios.' }
        ]
      },
      {
        titulo: 'Custos do comprador',
        itens: [
          { titulo: 'ITBI', texto: 'Imposto municipal pago pelo comprador antes do registro. A base de cálculo é o valor declarado da venda (STJ, Tema 1.113), não o valor venal de referência da Prefeitura. Em Suzano a alíquota informada é de 2% — confirmar na Prefeitura no caso concreto.' },
          { titulo: 'Cartório', texto: 'Escritura no Tabelionato de Notas (dispensada quando há financiamento bancário, pois o contrato do banco tem força de escritura) e registro no Cartório de Registro de Imóveis. Valores pela tabela oficial de emolumentos de SP, vigente desde 08/01/2026.' },
          { titulo: 'Na prática', texto: 'Orientar o cliente a reservar algo entre 4% e 5% do valor do imóvel para ITBI, escritura e registro.' },
          { texto: 'Só é dono quem registra: o negócio se conclui com o registro na matrícula, não com a assinatura.' }
        ]
      },
      {
        titulo: 'Comissão de corretagem',
        itens: [
          { titulo: 'Referência', texto: 'A tabela referencial do CRECI-SP indica de 6% a 8% para venda de imóvel urbano (6% é o mais praticado). O percentual da Essense é o que estiver na autorização de venda.' },
          { titulo: 'Quem paga', texto: 'Em regra, o vendedor. Pode ser transferida ao comprador, desde que ele seja informado antes, com o valor destacado do preço (STJ, Tema 938).' },
          { titulo: 'Quando é devida', texto: 'Quando o negócio é fechado pela aproximação feita pela imobiliária, mesmo que as partes desistam depois por arrependimento (Código Civil, art. 725). Emitir nota fiscal ou recibo.' }
        ]
      },
      {
        titulo: 'Ética e prevenção à lavagem de dinheiro',
        itens: [
          { texto: 'Nunca esconder defeitos ou pendências conhecidas do imóvel, nem prometer o que não depende da imobiliária (aprovação de crédito, prazo de cartório).' },
          { texto: 'Pagamentos em espécie de R$ 100 mil ou mais, ou operações suspeitas, devem ser comunicados ao COAF pela imobiliária (Resolução COFECI 1.336/2014). Nunca avisar o cliente sobre a comunicação.' },
          { texto: 'Em janeiro de cada ano, a imobiliária faz a declaração anual ao COFECI/CRECI, mesmo sem operações a comunicar.' }
        ]
      }
    ]
  },
  financiamento: {
    atualizadoEm: '10/12/2026',
    aviso: 'Regras gerais dos bancos e do governo, que mudam com frequência. Taxas, percentual financiado e aprovação dependem do banco, do imóvel e da análise de crédito de cada cliente. Sempre confirmar na simulação oficial antes de passar números ao cliente.',
    secoes: [
      {
        titulo: 'Como funciona (passo a passo)',
        itens: [
          { texto: '1. Simulação no site ou no correspondente bancário (Caixa, Itaú, Bradesco, Santander, BB…). Comparar o CET (custo efetivo total), não só a taxa de juros.' },
          { texto: '2. Análise de crédito do comprador com os documentos de renda — costuma sair a carta de crédito com o valor aprovado.' },
          { texto: '3. Avaliação do imóvel pelo engenheiro do banco. O banco financia sobre o menor valor entre o preço de venda e a avaliação.' },
          { texto: '4. Análise jurídica do imóvel e do vendedor, assinatura do contrato, pagamento do ITBI e registro no cartório.' },
          { texto: '5. Após o registro, o banco libera o dinheiro ao vendedor. Prazo médio total: 30 a 60 dias.' }
        ]
      },
      {
        titulo: 'Quanto o banco financia',
        itens: [
          { titulo: 'Entrada', texto: 'Na Caixa (SBPE), referência atual de até 80% do imóvel pela tabela SAC (entrada de 20%) e até 70% pela Price. Outros bancos variam entre 70% e 80%.' },
          { titulo: 'Prestação', texto: 'A parcela não pode passar de cerca de 30% da renda bruta familiar. Pode somar renda com cônjuge ou familiar.' },
          { titulo: 'Prazo e idade', texto: 'Até 35 anos (420 meses). A idade do comprador mais o prazo não pode passar de 80 anos e 6 meses.' },
          { titulo: 'SAC x Price', texto: 'SAC: parcela começa maior e vai caindo, paga menos juros no total. Price: parcela fixa e menor no começo, paga mais juros no total.' }
        ]
      },
      {
        titulo: 'SFH, SFI e FGTS',
        itens: [
          { titulo: 'SFH', texto: 'Para imóveis avaliados em até R$ 2,25 milhões (Resolução CMN 5.255/2025). Tem juros limitados e permite usar o FGTS.' },
          { titulo: 'SFI', texto: 'Acima desse valor: taxas livres e sem uso do FGTS.' },
          { titulo: 'Quem pode usar o FGTS', texto: 'Ter pelo menos 3 anos de trabalho com carteira assinada (somando todos os empregos); imóvel residencial urbano para morar, na cidade onde mora há pelo menos 1 ano ou onde trabalha; não ter imóvel residencial nessa cidade, nas cidades vizinhas nem na mesma região metropolitana; não ter financiamento ativo no SFH em nenhum lugar do país.' },
          { titulo: 'Atenção em Suzano', texto: 'Suzano é da Região Metropolitana de São Paulo: quem já tem imóvel residencial na capital, em Mogi, Poá, Itaquaquecetuba ou outra cidade da região não pode usar o FGTS nessa compra.' },
          { titulo: 'Para quê', texto: 'Entrada, amortizar ou quitar o saldo devedor e pagar parte das prestações. Não pode ser usado para imóvel comercial, terreno sem construção ou imóvel de veraneio.' }
        ]
      },
      {
        titulo: 'Minha Casa, Minha Vida',
        itens: [
          { titulo: 'Faixas (área urbana)', texto: 'Renda bruta familiar mensal (Portaria MCID 333/2026): Faixa 1 até R$ 3.200; Faixa 2 até R$ 5.000; Faixa 3 até R$ 9.600; Faixa 4 até R$ 13.000.' },
          { titulo: 'Valor do imóvel', texto: 'Faixa 4: imóvel de até R$ 600 mil. Faixa 3: até R$ 400 mil. Faixas 1 e 2: de R$ 210 mil a R$ 275 mil, conforme o município.' },
          { titulo: 'Vantagens', texto: 'Juros menores que o SBPE e, nas faixas mais baixas, subsídio do governo na entrada. Não ter imóvel nem ter recebido benefício habitacional antes.' },
          { texto: 'Os valores do programa são atualizados por portaria do Ministério das Cidades: confirmar na simulação da Caixa.' }
        ]
      },
      {
        titulo: 'Documentos do comprador',
        itens: [
          { titulo: 'Pessoais', texto: 'RG e CPF, certidão de estado civil, comprovante de residência atual, declaração de IR completa com recibo (se declarar).' },
          { titulo: 'Renda — CLT', texto: '3 últimos holerites (ou 6, se a renda variar) e carteira de trabalho.' },
          { titulo: 'Renda — autônomo / empresário', texto: 'Extratos bancários dos últimos 6 meses, declaração de IR, pró-labore e contrato social (empresário), ou DECORE feita pelo contador.' },
          { titulo: 'Aposentado', texto: 'Extrato de benefício do INSS (último mês).' },
          { titulo: 'FGTS', texto: 'Extrato atualizado de todas as contas do FGTS e carteira de trabalho.' }
        ]
      },
      {
        titulo: 'Documentos do imóvel e do vendedor',
        itens: [
          { texto: 'Matrícula atualizada com ônus reais, IPTU, habite-se/averbação da construção, declaração de quitação do condomínio e documentos pessoais do vendedor (e do cônjuge).' },
          { texto: 'Imóvel com construção não averbada, área irregular ou pendência na matrícula geralmente não é aceito pelo banco até ser regularizado.' }
        ]
      },
      {
        titulo: 'Custos além da entrada',
        itens: [
          { texto: 'ITBI (em Suzano, 2% — confirmar na Prefeitura), registro do contrato no Cartório de Registro de Imóveis e tarifa de avaliação do banco.' },
          { texto: 'Nas parcelas entram também os seguros obrigatórios (morte e invalidez permanente — MIP — e danos físicos ao imóvel — DFI) e a taxa de administração, quando houver.' },
          { texto: 'O contrato do banco tem força de escritura: não precisa pagar escritura em Tabelionato.' }
        ]
      },
      {
        titulo: 'Outras opções',
        itens: [
          { titulo: 'Consórcio', texto: 'Sem juros (tem taxa de administração), mas sem data certa para usar a carta: depende de sorteio ou lance.' },
          { titulo: 'Crédito com garantia de imóvel', texto: 'Para quem já tem imóvel quitado e quer crédito com juros menores. Não é financiamento para comprar.' },
          { titulo: 'Financiamento direto com o vendedor', texto: 'Possível com contrato bem feito e garantia (alienação fiduciária). Indicar acompanhamento de advogado.' }
        ]
      },
      {
        titulo: 'Cuidados no atendimento',
        itens: [
          { texto: 'Nunca prometer aprovação, taxa ou prazo: quem decide é o banco.' },
          { texto: 'Orientar o cliente a não fazer novas dívidas, não financiar carro e manter o nome limpo durante a análise.' },
          { texto: 'Não pedir senha de banco, do gov.br ou do FGTS: o próprio cliente consulta e envia os extratos.' }
        ]
      }
    ]
  },
  atendimento: {
    atualizadoEm: '10/12/2026',
    aviso: 'Padrão de atendimento da Essense para recepção, telefone e WhatsApp. Imobiliária: Rua Ipiranga, 202 – Vila Paiva – Suzano/SP · (11) 4748-8349 / (11) 4748-8347 · CRECI-SP J-31282.',
    secoes: [
      {
        titulo: 'Primeiro contato',
        itens: [
          { titulo: 'Rapidez', texto: 'Responder todo contato o quanto antes — a meta é até 5 minutos em horário comercial. Quem responde primeiro costuma levar o cliente.' },
          { titulo: 'Apresentação', texto: 'Cumprimentar, dizer o nome e a Essense Imóveis, e perguntar o nome do cliente. Tratar sempre com cordialidade e por “você” / “senhor(a)”, conforme o cliente.' },
          { titulo: 'Fora do horário', texto: 'O assistente do WhatsApp responde dúvidas de Locação e registra o pedido. No dia seguinte, a equipe retoma pelos Pedidos do portal.' }
        ]
      },
      {
        titulo: 'Entender o que o cliente quer',
        itens: [
          { titulo: 'Perguntas-chave', texto: 'Quer comprar, alugar, vender ou anunciar? Qual região/bairro? Tipo de imóvel e quantos quartos? Faixa de valor? Pretende financiar ou usar FGTS? Para quando?' },
          { titulo: 'Já é cliente?', texto: 'Inquilino ou proprietário com contrato: pedir nome completo ou CPF do titular e o endereço do imóvel antes de passar qualquer informação.' },
          { texto: 'Anotar as respostas para que o colega não precise perguntar tudo de novo.' }
        ]
      },
      {
        titulo: 'Para quem encaminhar',
        itens: [
          { titulo: 'Locação', texto: 'Quero alugar, contratos, boleto, reparos, vistoria, rescisão e renovação.' },
          { titulo: 'Vendas', texto: 'Quero comprar, quero vender ou avaliar meu imóvel, visitas e propostas de compra.' },
          { titulo: 'Financiamento', texto: 'Simulação, uso do FGTS, Minha Casa Minha Vida e andamento do crédito no banco.' },
          { titulo: 'Como', texto: 'Passar o contato com o resumo do pedido e avisar o cliente quem vai atendê-lo e em quanto tempo. Nunca deixar o cliente sem retorno.' }
        ]
      },
      {
        titulo: 'WhatsApp',
        itens: [
          { texto: 'Mensagens curtas e claras, uma informação por vez. Áudio só se o cliente preferir.' },
          { texto: 'Não mandar endereço exato do imóvel para quem ainda não foi qualificado.' },
          { texto: 'Combinar com a equipe quem responde cada conversa para o cliente não receber duas respostas (assistente + atendente).' },
          { texto: 'Nada de envio em massa para quem não pediu: só mandar ofertas para quem demonstrou interesse.' }
        ]
      },
      {
        titulo: 'Visitas',
        itens: [
          { texto: 'Agendar com dia, horário e endereço; confirmar no dia anterior e no dia da visita.' },
          { texto: 'Pedir nome completo e documento de quem vai visitar e colher a ficha de visita assinada.' },
          { texto: 'Avisar o proprietário ou o morador com antecedência.' }
        ]
      },
      {
        titulo: 'Recepção e telefone',
        itens: [
          { texto: 'Atender até o 3º toque: “Essense Imóveis, [seu nome], bom dia/boa tarde”.' },
          { texto: 'Se o responsável não estiver, anotar nome, telefone, assunto e melhor horário, e repassar na hora.' },
          { texto: 'Cliente presencial: oferecer água/café, confirmar o assunto e chamar o setor certo.' }
        ]
      },
      {
        titulo: 'Proteção de dados (LGPD)',
        itens: [
          { texto: 'Pedir só os dados necessários para o atendimento e usar apenas para essa finalidade.' },
          { texto: 'Não passar dados de inquilinos ou proprietários a terceiros (inclusive dados de contato, valores e situação de pagamento).' },
          { texto: 'Documentos de clientes ficam no sistema da imobiliária, nunca em celular pessoal ou grupos de WhatsApp.' },
          { texto: 'Se o cliente pedir para não receber mais mensagens ou apagar seus dados, registrar e atender. Política de privacidade: /privacidade.' }
        ]
      },
      {
        titulo: 'Reclamações',
        itens: [
          { texto: 'Ouvir sem interromper, pedir desculpas pelo transtorno e anotar tudo.' },
          { texto: 'Dar um prazo de retorno realista e cumprir. Se não for da sua alçada, passar à coordenação no mesmo dia.' },
          { texto: 'Nunca discutir com o cliente nem prometer o que não depende de você.' }
        ]
      },
      {
        titulo: 'Golpes e segurança',
        itens: [
          { texto: 'A Essense não pede depósito antecipado para “reservar” imóvel de aluguel nem cobra taxa de visita. Se o cliente relatar isso, alertar que é golpe.' },
          { texto: 'Boletos e dados de pagamento só pelos canais oficiais. Na dúvida, o cliente pode confirmar pelo (11) 4748-8349.' },
          { texto: 'Desconfiar de quem pede dados de terceiros ou insiste em pagar em dinheiro vivo: avisar a coordenação.' }
        ]
      }
    ]
  }
};
