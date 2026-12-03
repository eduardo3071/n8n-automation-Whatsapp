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
    atualizadoEm: '03/12/2026',
    aviso: 'Regras gerais. Valores, índice, multa e garantia de cada cliente dependem do contrato e do imóvel.',
    secoes: [
      {
        titulo: 'Prazos e rescisão',
        itens: [
          { titulo: 'Residencial', texto: 'Prazo padrão de 30 meses (Lei do Inquilinato). Em geral há isenção da multa rescisória após o 12º mês, com aviso prévio de 30 dias. Saída antes disso gera multa proporcional ao tempo que falta.' },
          { titulo: 'Comercial', texto: 'Prazo negociável (normalmente 12, 24 ou 36 meses), sem isenção automática de multa antes do fim, salvo negociação no contrato.' }
        ]
      },
      {
        titulo: 'Garantias',
        itens: [
          { titulo: 'Seguro fiança', texto: 'A opção mais ágil. Substitui o fiador mediante taxa mensal ou anual paga à seguradora, calculada sobre aluguel + encargos e após análise do CPF. Não exige imóvel de terceiros e a aprovação é rápida.' },
          { titulo: 'Outras opções', texto: 'Se o imóvel aceitar: fiador com imóvel quitado e registrado na região; título de capitalização ou caução (em geral 3 vezes o valor da locação, devolvido no final se não houver pendências).' },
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
  vendas: PREENCHER,
  financiamento: PREENCHER,
  atendimento: PREENCHER
};
