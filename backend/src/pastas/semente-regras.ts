// Pastas sugeridas a partir da aba Regras do portal (site/content/regras.ts).
// Completam a árvore inicial: Vendas, Financiamento e Atendimento geral ganham subpastas
// (a IA tira as dúvidas gerais e só as pastas "equipe" criam pedido), Locação ganha
// algumas pastas novas e as regras que são só da equipe vão para Organização interna › Manual da equipe.
//
// Na árvore que já existe, o portal oferece estas pastas com o botão "Adicionar pastas sugeridas":
// só cria as que faltam (pelo identificador) e nunca muda o que a equipe já editou.

import type { PastaSemente } from "./semente";

const SUBMENU = { mensagem1: "Certo! Sobre *{pasta}*, escolha uma opção ou escreva sua dúvida:", mensagem2: "{menu}" };
const FINAL = { mensagem1: "Pode mandar sua dúvida sobre *{pasta}*. 😊", mensagem2: "" };
const SITE = "https://essenseimoveis.vercel.app";

/** Pastas que já existiam e passam a ter subpastas: a própria pasta muda de "equipe" para "assistente". */
export const MUDANCAS_EXISTENTES: Record<string, Partial<PastaSemente>> = {
  vendas: {
    resumo: "comprar ou vender um imóvel",
    responde: "assistente",
    conteudo: `- Tire dúvidas gerais de compra e venda com o conteúdo das subpastas. Quem mostra imóveis, agenda visita, avalia, negocia e faz proposta é um corretor: nesses casos, registre o atendimento (assunto: vendas) com o que o cliente quer, região, tipo e faixa de valor.
- Valores de impostos e cartório são estimativas: o valor exato sai no caso concreto (Prefeitura e cartório).
- Nunca prometa aprovação de crédito, prazo de cartório ou desconto no preço.`,
    mensagem1: "Ótimo! Você está no atendimento de *Vendas* da Essense. 🏡",
    mensagem2: "Você quer comprar ou vender? Escolha uma opção ou me conta o que precisa:\n\n{menu}",
  },
  financiamento: {
    resumo: "crédito, FGTS, simulação",
    responde: "assistente",
    conteudo: `- Tire dúvidas gerais com o conteúdo das subpastas. Simulação, análise de crédito e andamento no banco são com a equipe de crédito: registre o atendimento (assunto: financiamento) com renda bruta familiar, idade, se já tem imóvel na região, valor do imóvel e da entrada.
- As regras dos bancos e do governo mudam com frequência: diga que os números são de referência e que a simulação oficial confirma.
- Nunca prometa aprovação, taxa ou prazo: quem decide é o banco.
- Oriente a não fazer novas dívidas e manter o nome limpo durante a análise.
- Nunca peça senha de banco, do gov.br ou do FGTS: o próprio cliente consulta e envia os extratos.`,
    mensagem1: "Certo! Você está no atendimento de *Financiamento* da Essense. 💰",
    mensagem2: "Posso tirar suas dúvidas ou te passar para a equipe de crédito. Escolha uma opção ou escreva sua pergunta:\n\n{menu}",
  },
  geral: {
    resumo: "falar com uma pessoa, reclamações, segurança",
    responde: "assistente",
    conteudo:
      "Essense Imóveis (CRECI-SP J-31282): Rua Ipiranga, 202 – Vila Paiva – Suzano/SP. Central (11) 4748-8349 e (11) 4748-8347. Assuntos que você não resolve: registre o atendimento (assunto: atendimento) com um resumo.",
    mensagem1: "Certo! Como posso te ajudar? 🙋",
    mensagem2: "{menu}",
  },
};

export const SUGESTOES: PastaSemente[] = [
  // ---------------- Locação ----------------
  {
    slug: "imoveis-para-alugar",
    pai: "quero-alugar",
    nome: "Imóveis disponíveis",
    icone: "🔎",
    resumo: "ver os imóveis para alugar no site",
    palavrasChave: ["imoveis para alugar", "imoveis disponiveis", "tem imovel", "tem casa", "tem apartamento", "opcoes de imovel"],
    assunto: "interesse",
    conteudo: `- Os imóveis para alugar estão no site da Essense: ${SITE}/imoveis/para-alugar (dá para filtrar por bairro, tipo e valor e escrever o que procura, ex.: "casa com quintal no Centro").
- Você não consulta disponibilidade nem agenda visita: se o cliente gostou de um imóvel (peça o código, ex.: CA0467) ou quer ajuda para procurar, registre o atendimento (assunto: interesse) com região, tipo, faixa de valor e garantia pretendida.`,
    ...FINAL,
  },
  {
    slug: "contrato-prazos",
    pai: "quero-alugar",
    nome: "Contrato e prazos",
    icone: "📝",
    resumo: "prazo do contrato e multa por sair antes",
    palavrasChave: ["prazo do contrato", "quanto tempo de contrato", "30 meses", "contrato de aluguel", "multa contratual"],
    conteudo: `- Residencial: prazo padrão de 30 meses (Lei do Inquilinato). Quem sai antes do fim paga a multa do contrato, proporcional ao tempo que falta. A isenção após o 12º mês, com aviso de 30 dias, só vale se estiver no contrato. Pela lei, fica isento quem for transferido pelo empregador para outra cidade, avisando com 30 dias.
- Comercial: prazo negociável (normalmente 12, 24 ou 36 meses), sem isenção automática de multa antes do fim, salvo negociação.
- O boleto mensal inclui aluguel e encargos (IPTU, condomínio e seguro incêndio, quando administrados pela imobiliária). O aluguel é reajustado a cada 12 meses pelo índice do contrato.`,
    ...FINAL,
  },
  {
    slug: "emergencia",
    pai: "sou-inquilino",
    nome: "Emergência no imóvel",
    icone: "🚨",
    resumo: "gás, curto, vazamento forte",
    palavrasChave: ["cheiro de gas", "vazamento de gas", "curto circuito", "fio faiscando", "faisca", "pegando fogo", "incendio", "alagando", "vazamento forte", "emergencia"],
    assunto: "manutencao",
    conteudo: `URGENTE. Antes de tudo, oriente a segurança:
- Cheiro de gás: não acender luz nem fósforo, fechar o registro do gás e abrir portas e janelas.
- Fio faiscando ou curto: desligar o disjuntor geral.
- Vazamento forte: fechar o registro geral de água.
- Se houver perigo (fogo, gás forte, pessoa ferida): ligar para os Bombeiros (193).
Depois, peça nome ou CPF do titular e o endereço e registre o atendimento (assunto: manutencao) informando que é URGENTE.`,
    mensagem1: "⚠️ Se houver perigo (fogo, cheiro forte de gás ou alguém ferido), ligue agora para os *Bombeiros: 193*.",
    mensagem2: "Me conta o que está acontecendo que eu te oriento e já aviso a equipe.",
  },

  // ---------------- Vendas ----------------
  {
    slug: "quero-comprar",
    pai: "vendas",
    nome: "Quero comprar",
    icone: "🏠",
    resumo: "imóveis à venda, documentos, custos e proposta",
    palavrasChave: ["quero comprar", "comprar um", "comprar uma", "comprar imovel", "comprar casa", "comprar apartamento", "procuro imovel para comprar"],
    assunto: "vendas",
    conteudo: "Para quem quer comprar: entenda região, tipo de imóvel, quantos quartos, faixa de valor, se vai financiar ou usar FGTS e para quando. Para ver imóveis, visitar ou fazer proposta, registre o atendimento (assunto: vendas).",
    ...SUBMENU,
  },
  {
    slug: "imoveis-a-venda",
    pai: "quero-comprar",
    nome: "Imóveis à venda",
    icone: "🔎",
    resumo: "ver os imóveis no site",
    palavrasChave: ["imoveis a venda", "imoveis para comprar", "tem casa a venda", "tem apartamento a venda", "opcoes para comprar"],
    conteudo: `- Os imóveis à venda estão no site da Essense: ${SITE}/imoveis/a-venda (filtros por cidade, bairro, tipo e valor; dá para escrever o que procura, ex.: "sobrado com 3 quartos até 600 mil").
- Se o cliente gostou de um imóvel (peça o código, ex.: SO0541) ou quer que um corretor procure para ele, registre o atendimento (assunto: vendas) com o código ou o perfil procurado.
- Endereço exato do imóvel só é passado pelo corretor.`,
    ...FINAL,
  },
  {
    slug: "documentos-comprador",
    pai: "quero-comprar",
    nome: "Documentos para comprar",
    icone: "📄",
    resumo: "o que o comprador precisa apresentar",
    palavrasChave: ["documentos para comprar", "documentos do comprador", "documentacao para compra"],
    conteudo: `- Pessoa física: RG e CPF, certidão de estado civil (e documentos do cônjuge), comprovante de residência e, se for financiar, comprovantes de renda e extrato do FGTS.
- Pessoa jurídica: contrato social, cartão CNPJ e documentos dos sócios.`,
    ...FINAL,
  },
  {
    slug: "custos-compra",
    pai: "quero-comprar",
    nome: "Custos da compra",
    icone: "🧮",
    resumo: "ITBI, escritura e registro",
    palavrasChave: ["itbi", "escritura", "registro do imovel", "custos da compra", "taxas de cartorio", "cartorio"],
    conteudo: `- ITBI: imposto municipal pago pelo comprador antes do registro, calculado sobre o valor da venda. Em Suzano a alíquota informada é de 2% (a Prefeitura confirma no caso concreto).
- Cartório: escritura no Tabelionato de Notas (dispensada quando há financiamento bancário, pois o contrato do banco tem força de escritura) e registro no Cartório de Registro de Imóveis, pela tabela oficial de SP.
- Na prática, reservar entre 4% e 5% do valor do imóvel para ITBI, escritura e registro.
- Só é dono quem registra: o negócio se conclui com o registro na matrícula, não com a assinatura.`,
    ...FINAL,
  },
  {
    slug: "proposta-sinal",
    pai: "quero-comprar",
    nome: "Proposta e sinal",
    icone: "🤝",
    resumo: "como fazer proposta e o que é o sinal",
    palavrasChave: ["proposta", "contraproposta", "sinal", "arras", "fazer uma oferta"],
    conteudo: `- A proposta é sempre por escrito: preço, forma de pagamento (à vista, financiamento, FGTS, permuta), valor do sinal, prazo de resposta e prazo de entrega das chaves. Contraproposta também por escrito.
- Sinal (arras): se quem pagou desistir, perde o sinal; se quem recebeu desistir, devolve em dobro (Código Civil, arts. 417 a 420). O documento diz se há direito de arrependimento.
- O sinal é pago por transferência, conforme o contrato, sempre com recibo. Nunca em espécie sem recibo.
- Para fazer uma proposta, registre o atendimento (assunto: vendas) com o código do imóvel e a oferta do cliente.`,
    ...FINAL,
  },
  {
    slug: "quero-vender",
    pai: "vendas",
    nome: "Quero vender",
    icone: "🏷",
    resumo: "vender ou anunciar meu imóvel",
    palavrasChave: ["quero vender", "vender meu", "vender minha", "vender o meu", "vender a minha", "anunciar meu imovel", "anunciar minha casa"],
    assunto: "vendas",
    conteudo: `- Para vender com a Essense: o proprietário (e o cônjuge, se casado) assina uma autorização de venda com preço, comissão, prazo e se é com ou sem exclusividade.
- O corretor sugere o valor com base em vendas recentes e anúncios parecidos da região.
- Para avaliar ou anunciar, peça endereço (bairro e cidade), tipo, metragem, se está quitado e com escritura/matrícula em nome do vendedor, e registre o atendimento (assunto: vendas).`,
    ...SUBMENU,
  },
  {
    slug: "documentos-vendedor",
    pai: "quero-vender",
    nome: "Documentos para vender",
    icone: "📄",
    resumo: "documentos do imóvel e do vendedor",
    palavrasChave: ["documentos para vender", "documentos do vendedor", "documentacao para venda", "matricula atualizada", "habite-se", "habite se"],
    conteudo: `- Imóvel: matrícula atualizada com certidão de ônus reais (validade de 30 dias), IPTU ou certidão negativa de débitos municipais, declaração de quitação do condomínio e habite-se, quando houver.
- Pessoa física: RG e CPF, certidão de casamento ou nascimento atualizada (e pacto antenupcial, se houver) e comprovante de residência. Por cautela, certidões da Justiça Federal, Estadual e do Trabalho e da Receita Federal.
- Pessoa jurídica: contrato social e última alteração, cartão CNPJ, certidões negativas da empresa e documentos dos sócios.
- Imóvel financiado, com penhora, inventário ou construção não averbada pode ser vendido, mas precisa de cuidados: o corretor orienta caso a caso.`,
    ...FINAL,
  },
  {
    slug: "comissao",
    pai: "quero-vender",
    nome: "Comissão e custos do vendedor",
    icone: "%",
    resumo: "quanto custa vender com a imobiliária",
    palavrasChave: ["comissao", "corretagem", "quanto cobra para vender", "taxa para vender"],
    conteudo: `- A comissão de corretagem fica na autorização de venda. Como referência, a tabela do CRECI-SP indica de 6% a 8% para imóvel urbano; o percentual é combinado com o corretor.
- Em regra, quem paga é o vendedor. Pode ser transferida ao comprador, desde que ele seja informado antes e o valor fique destacado do preço.
- A comissão é devida quando o negócio é fechado pela aproximação feita pela imobiliária.`,
    ...FINAL,
  },
  {
    slug: "avaliar-anunciar",
    pai: "quero-vender",
    nome: "Avaliar ou anunciar meu imóvel",
    icone: "📣",
    resumo: "um corretor entra em contato",
    palavrasChave: ["avaliar meu", "avaliar minha", "avaliacao do meu", "avaliacao da minha", "quanto vale meu", "quanto vale minha"],
    responde: "equipe",
    assunto: "vendas",
    conteudo: "Um corretor continua a conversa para avaliar ou anunciar o imóvel.",
    mensagem1: "Perfeito! Um corretor da Essense vai continuar a conversa por aqui para avaliar o seu imóvel. 🏷",
    mensagem2: "Para adiantar, me conta: qual o bairro e a cidade, o tipo (casa, apartamento, terreno…) e a metragem aproximada?",
  },
  {
    slug: "falar-corretor",
    pai: "vendas",
    nome: "Falar com um corretor",
    icone: "🧑‍💼",
    resumo: "visitas, propostas e atendimento personalizado",
    palavrasChave: ["falar com corretor", "falar com um corretor", "agendar visita", "marcar visita", "quero visitar"],
    responde: "equipe",
    assunto: "vendas",
    conteudo: "Um corretor continua a conversa pelo WhatsApp.",
    mensagem1: "Ótimo! Um dos nossos corretores vai continuar a conversa por aqui assim que possível. 🏡",
    mensagem2: "Para adiantar, me conta: você quer *comprar* ou *vender*? Qual região e faixa de valor?",
  },

  // ---------------- Financiamento ----------------
  {
    slug: "como-funciona-financiamento",
    pai: "financiamento",
    nome: "Como funciona",
    icone: "🪜",
    resumo: "passo a passo e prazo do financiamento",
    palavrasChave: ["como funciona o financiamento", "passo a passo", "quanto tempo demora o financiamento", "etapas do financiamento", "carta de credito"],
    conteudo: `1. Simulação no banco ou correspondente (Caixa, Itaú, Bradesco, Santander, BB…). Comparar o CET (custo efetivo total), não só a taxa.
2. Análise de crédito com os documentos de renda: costuma sair a carta de crédito com o valor aprovado.
3. Avaliação do imóvel pelo engenheiro do banco. O banco financia sobre o menor valor entre o preço e a avaliação.
4. Análise jurídica do imóvel e do vendedor, assinatura do contrato, pagamento do ITBI e registro no cartório.
5. Após o registro, o banco libera o dinheiro ao vendedor. Prazo médio total: 30 a 60 dias.`,
    ...FINAL,
  },
  {
    slug: "quanto-financia",
    pai: "financiamento",
    nome: "Quanto o banco financia",
    icone: "📊",
    resumo: "entrada, parcela, prazo, SAC e Price",
    palavrasChave: ["entrada", "quanto o banco financia", "quanto consigo financiar", "parcela", "prestacao", "tabela sac", "tabela price", "sac ou price"],
    conteudo: `- Entrada: na Caixa (SBPE), referência de até 80% do imóvel pela tabela SAC (entrada de 20%) e até 70% pela Price. Outros bancos variam entre 70% e 80%.
- Parcela: não pode passar de cerca de 30% da renda bruta familiar. Dá para somar renda com cônjuge ou familiar.
- Prazo: até 35 anos (420 meses). Idade do comprador + prazo não pode passar de 80 anos e 6 meses.
- SAC: parcela começa maior e vai caindo, paga menos juros no total. Price: parcela fixa e menor no começo, paga mais juros no total.`,
    ...FINAL,
  },
  {
    slug: "fgts",
    pai: "financiamento",
    nome: "Usar o FGTS",
    icone: "🧰",
    resumo: "quem pode usar e para quê",
    palavrasChave: ["fgts", "usar o fgts", "usar meu fgts", "sfh", "sfi", "saldo do fgts"],
    conteudo: `- Quem pode: pelo menos 3 anos de carteira assinada (somando todos os empregos); imóvel residencial urbano para morar, na cidade onde mora há pelo menos 1 ano ou onde trabalha; não ter imóvel residencial nessa cidade, nas vizinhas nem na mesma região metropolitana; não ter financiamento ativo no SFH no país.
- Atenção em Suzano: é Região Metropolitana de São Paulo. Quem já tem imóvel residencial na capital, em Mogi, Poá, Itaquaquecetuba ou outra cidade da região não pode usar o FGTS nessa compra.
- Para quê: entrada, amortizar ou quitar o saldo devedor e pagar parte das prestações. Não vale para imóvel comercial, terreno sem construção ou imóvel de veraneio.
- SFH (imóveis avaliados em até R$ 2,25 milhões): juros limitados e permite FGTS. SFI (acima disso): taxas livres e sem FGTS.`,
    ...FINAL,
  },
  {
    slug: "mcmv",
    pai: "financiamento",
    nome: "Minha Casa, Minha Vida",
    icone: "🏘",
    resumo: "faixas de renda e valor do imóvel",
    palavrasChave: ["minha casa minha vida", "mcmv", "faixa 1", "faixa 2", "faixa 3", "faixa 4", "subsidio", "programa do governo"],
    conteudo: `- Faixas pela renda bruta familiar mensal (área urbana): Faixa 1 até R$ 3.200; Faixa 2 até R$ 5.000; Faixa 3 até R$ 9.600; Faixa 4 até R$ 13.000.
- Valor do imóvel: Faixa 4 até R$ 600 mil; Faixa 3 até R$ 400 mil; Faixas 1 e 2 de R$ 210 mil a R$ 275 mil, conforme o município.
- Vantagens: juros menores que o SBPE e, nas faixas mais baixas, subsídio do governo na entrada. Não pode ter imóvel nem ter recebido benefício habitacional antes.
- Os valores mudam por portaria do Ministério das Cidades: a simulação da Caixa confirma.`,
    ...FINAL,
  },
  {
    slug: "documentos-financiamento",
    pai: "financiamento",
    nome: "Documentos para financiar",
    icone: "📄",
    resumo: "renda, FGTS e documentos do imóvel",
    palavrasChave: ["documentos para financiar", "documentos do financiamento", "comprovante de renda", "holerite", "decore", "extrato do fgts"],
    conteudo: `- Pessoais: RG e CPF, certidão de estado civil, comprovante de residência e declaração de IR completa com recibo (se declarar).
- Renda CLT: 3 últimos holerites (ou 6, se a renda variar) e carteira de trabalho.
- Autônomo ou empresário: extratos bancários dos últimos 6 meses, declaração de IR, pró-labore e contrato social, ou DECORE feita pelo contador.
- Aposentado: extrato de benefício do INSS do último mês.
- FGTS: extrato atualizado de todas as contas e carteira de trabalho.
- Imóvel e vendedor: matrícula atualizada com ônus reais, IPTU, habite-se/averbação, quitação do condomínio e documentos do vendedor. Imóvel com construção não averbada ou pendência na matrícula geralmente não é aceito até ser regularizado.`,
    ...FINAL,
  },
  {
    slug: "custos-financiamento",
    pai: "financiamento",
    nome: "Custos além da entrada",
    icone: "🧮",
    resumo: "ITBI, registro, seguros e tarifas",
    palavrasChave: ["custos do financiamento", "taxas do financiamento", "seguro mip", "seguro dfi", "tarifa de avaliacao", "custos alem da entrada"],
    conteudo: `- ITBI (em Suzano, 2%; a Prefeitura confirma), registro do contrato no Cartório de Registro de Imóveis e tarifa de avaliação do banco.
- Nas parcelas entram os seguros obrigatórios (morte e invalidez, MIP, e danos físicos ao imóvel, DFI) e a taxa de administração, quando houver.
- O contrato do banco tem força de escritura: não precisa pagar escritura em Tabelionato.`,
    ...FINAL,
  },
  {
    slug: "outras-opcoes-credito",
    pai: "financiamento",
    nome: "Outras opções",
    icone: "🔀",
    resumo: "consórcio, home equity, direto com o vendedor",
    palavrasChave: ["consorcio", "home equity", "credito com garantia de imovel", "financiamento direto", "parcelar com o proprietario"],
    conteudo: `- Consórcio: sem juros (tem taxa de administração), mas sem data certa para usar a carta: depende de sorteio ou lance.
- Crédito com garantia de imóvel: para quem já tem imóvel quitado e quer crédito com juros menores. Não é financiamento para comprar.
- Financiamento direto com o vendedor: possível com contrato bem feito e garantia (alienação fiduciária). Recomenda-se acompanhamento de advogado.`,
    ...FINAL,
  },
  {
    slug: "simulacao",
    pai: "financiamento",
    nome: "Simular com a equipe de crédito",
    icone: "💬",
    resumo: "simulação, análise e andamento no banco",
    palavrasChave: ["simulacao", "simular", "fazer uma simulacao", "andamento do financiamento", "meu financiamento", "analise de credito"],
    responde: "equipe",
    assunto: "financiamento",
    conteudo: "A equipe de crédito continua a conversa.",
    mensagem1: "Combinado! Nossa equipe de crédito vai continuar a conversa por aqui assim que possível. 💰",
    mensagem2: "Para adiantar, me conta: o imóvel já está escolhido? Qual o valor aproximado do imóvel, quanto você tem de entrada (ou FGTS) e qual a renda bruta da família?",
  },

  // ---------------- Atendimento geral ----------------
  {
    slug: "falar-pessoa",
    pai: "geral",
    nome: "Falar com uma pessoa",
    icone: "🙋",
    resumo: "outros assuntos com a equipe",
    palavrasChave: ["atendente", "humano", "falar com alguem", "falar com uma pessoa", "falar com o responsavel", "curriculo", "trabalhe conosco", "parceria", "outro assunto"],
    responde: "equipe",
    assunto: "atendimento",
    conteudo: "Alguém da equipe continua a conversa.",
    mensagem1: "Combinado! Vou te passar para alguém da nossa equipe. 🙋",
    mensagem2: "Enquanto isso, me conta em poucas palavras o que você precisa, assim a gente já chega com a resposta.",
  },
  {
    slug: "reclamacoes",
    pai: "geral",
    nome: "Reclamações",
    icone: "📢",
    resumo: "algo não saiu como deveria",
    palavrasChave: ["reclama", "insatisfeit", "pessimo atendimento", "ninguem me responde", "absurdo", "procon"],
    responde: "equipe",
    assunto: "atendimento",
    conteudo: "A coordenação continua a conversa.",
    mensagem1: "Sinto muito pelo transtorno. 😔 Vou passar agora para a coordenação da Essense, que continua a conversa por aqui.",
    mensagem2: "Para agilizar, me conta o que aconteceu (e, se tiver, o nome ou CPF do titular do contrato).",
  },
  {
    slug: "golpes",
    pai: "geral",
    nome: "Golpes e segurança",
    icone: "🛡",
    resumo: "pedidos de depósito, boletos suspeitos",
    palavrasChave: ["golpe", "fraude", "deposito antecipado", "pediram deposito", "boleto falso", "pix para reservar", "taxa de visita"],
    conteudo: `- A Essense não pede depósito antecipado para "reservar" imóvel de aluguel nem cobra taxa de visita. Se alguém pediu isso, é golpe: não pague e não envie documentos.
- Boletos e dados de pagamento só pelos canais oficiais da Essense. Na dúvida, o cliente confirma pela central (11) 4748-8349.
- Se o cliente relatar um golpe ou algo suspeito, registre o atendimento (assunto: atendimento) com o que aconteceu.`,
    ...FINAL,
  },
  {
    slug: "privacidade",
    pai: "geral",
    nome: "Privacidade e dados",
    icone: "🔒",
    resumo: "LGPD, parar de receber mensagens",
    palavrasChave: ["lgpd", "meus dados", "apagar meus dados", "excluir meus dados", "parar de receber", "nao quero mais receber", "descadastrar", "privacidade"],
    conteudo: `- A Essense usa os dados só para o atendimento pedido e não passa dados de clientes a terceiros.
- Se o cliente pedir para não receber mais mensagens, ou para ver, corrigir ou apagar seus dados, registre o atendimento (assunto: atendimento) com o pedido; a equipe atende e confirma.
- Política de privacidade: ${SITE}/politica-de-privacidade`,
    ...FINAL,
  },

  // ---------------- Informações gerais ----------------
  {
    slug: "endereco-contatos",
    pai: "informacoes",
    nome: "Endereço e contatos",
    icone: "📍",
    resumo: "endereço, telefones e site",
    palavrasChave: ["endereco", "onde fica", "telefone da imobiliaria", "como chegar", "site da essense"],
    noMenu: false,
    conteudo: `- Essense Imóveis (CRECI-SP J-31282): Rua Ipiranga, 202 – Vila Paiva – Suzano/SP.
- Central (11) 4748-8349 e (11) 4748-8347; o (11) 4748-8349 também é o WhatsApp oficial.
- Site com os imóveis: ${SITE}`,
  },

  // ---------------- Organização interna › Manual da equipe (a IA não vê) ----------------
  { slug: "manual", pai: "interno", nome: "Manual da equipe", icone: "📘", resumo: "padrões de atendimento e de vendas (aba Regras)", noMenu: false, visivelIa: false },
  {
    slug: "manual-primeiro-contato",
    pai: "manual",
    nome: "Primeiro contato e qualificação",
    icone: "👋",
    noMenu: false,
    visivelIa: false,
    conteudo: `- Responder todo contato o quanto antes: meta de até 5 minutos em horário comercial.
- Cumprimentar, dizer o nome e a Essense Imóveis e perguntar o nome do cliente. Tratar por "você" ou "senhor(a)", conforme o cliente.
- Perguntas-chave: quer comprar, alugar, vender ou anunciar? Região/bairro? Tipo e quantos quartos? Faixa de valor? Vai financiar ou usar FGTS? Para quando?
- Já é cliente (inquilino ou proprietário): pedir nome completo ou CPF do titular e o endereço antes de passar qualquer informação.
- Anotar as respostas para o colega não perguntar tudo de novo.`,
  },
  {
    slug: "manual-whatsapp",
    pai: "manual",
    nome: "WhatsApp e telefone",
    icone: "📱",
    noMenu: false,
    visivelIa: false,
    conteudo: `- WhatsApp: mensagens curtas e claras, uma informação por vez; áudio só se o cliente preferir. Não mandar endereço exato para quem ainda não foi qualificado.
- Combinar quem responde cada conversa para o cliente não receber duas respostas (assistente + atendente). Quando a pasta é da equipe, o assistente fica em silêncio; o cliente volta ao menu digitando "menu".
- Nada de envio em massa: só mandar ofertas para quem demonstrou interesse.
- Telefone: atender até o 3º toque ("Essense Imóveis, [seu nome], bom dia/boa tarde"). Se o responsável não estiver, anotar nome, telefone, assunto e melhor horário e repassar na hora.
- Cliente presencial: oferecer água/café, confirmar o assunto e chamar o setor certo.`,
  },
  {
    slug: "manual-visitas",
    pai: "manual",
    nome: "Visitas",
    icone: "🗝",
    noMenu: false,
    visivelIa: false,
    conteudo: `- Agendar com dia, horário e endereço; confirmar no dia anterior e no dia da visita. Avisar o proprietário ou o morador com antecedência.
- Pedir nome completo e documento de quem vai visitar e colher a ficha de visita assinada (nome, CPF, data e imóvel): é a prova de que a Essense apresentou o imóvel e protege a comissão.
- Não deixar o visitante sozinho no imóvel e não entregar chaves sem autorização do proprietário.`,
  },
  {
    slug: "manual-captacao",
    pai: "manual",
    nome: "Captação e anúncios (vendas)",
    icone: "📸",
    noMenu: false,
    visivelIa: false,
    conteudo: `- Só anunciar com autorização de venda assinada pelo(s) proprietário(s), incluindo o cônjuge: preço, comissão, prazo e exclusividade.
- Conferir antes: matrícula em nome de quem vende, IPTU do ano, débitos de condomínio, financiamento/alienação, penhora ou inventário, área construída averbada (habite-se).
- Preço com base em comparativos da região; registrar na ficha o valor pedido e o mínimo aceito.
- Fotos boas, metragem, vagas, condomínio e IPTU corretos. Endereço exato só para cliente qualificado.
- Todo anúncio (portal, redes, placa, panfleto) traz o CRECI-SP J-31282 em destaque. Loteamento ou condomínio novo: número do registro da incorporação.
- Nada de "a partir de" enganoso, fotos de outro imóvel ou promessa de aprovação de crédito.
- Imóveis do site: aba Imóveis do site do portal.`,
  },
  {
    slug: "manual-negociacao",
    pai: "manual",
    nome: "Proposta, sinal e comissão",
    icone: "✍",
    noMenu: false,
    visivelIa: false,
    conteudo: `- Proposta e contraproposta sempre por escrito. Sinal por transferência (nunca em espécie sem recibo), com recibo. Deixar claro se o sinal é confirmatório ou se há direito de arrependimento.
- Comissão: o percentual é o da autorização de venda (referência CRECI-SP 6% a 8%). Em regra paga pelo vendedor; pode ser transferida ao comprador se informado antes e destacado do preço (STJ, Tema 938). Devida quando o negócio sai pela aproximação da imobiliária (CC, art. 725). Emitir nota fiscal ou recibo.
- Desconto ou exceção na comissão: confirmar com a coordenação.`,
  },
  {
    slug: "manual-etica",
    pai: "manual",
    nome: "Ética, COAF e LGPD",
    icone: "⚖",
    noMenu: false,
    visivelIa: false,
    conteudo: `- Nunca esconder defeitos ou pendências conhecidas do imóvel, nem prometer o que não depende da imobiliária.
- Pagamentos em espécie de R$ 100 mil ou mais, ou operações suspeitas, são comunicados ao COAF pela imobiliária (Resolução COFECI 1.336/2014). Nunca avisar o cliente sobre a comunicação. Declaração anual ao COFECI/CRECI em janeiro.
- LGPD: pedir só os dados necessários; não passar dados de inquilinos ou proprietários a terceiros; documentos de clientes ficam no sistema da imobiliária, nunca em celular pessoal ou grupos de WhatsApp; pedidos de exclusão ou de parar de receber mensagens são registrados e atendidos.
- Reclamações: ouvir sem interromper, pedir desculpas, anotar tudo, dar prazo realista e cumprir. Fora da sua alçada: coordenação no mesmo dia. Nunca discutir com o cliente.
- Golpes: desconfiar de quem pede dados de terceiros ou insiste em pagar em dinheiro vivo; avisar a coordenação.`,
  },
];
