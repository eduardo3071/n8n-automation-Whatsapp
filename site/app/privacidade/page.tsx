import type { Metadata } from 'next';

// Página pública (fora da senha), exigida pela Meta para publicar o app do WhatsApp.
export const metadata: Metadata = {
  title: 'Política de Privacidade',
  robots: { index: true, follow: true }
};

const ATUALIZADO = '04/12/2026';

export default function Privacidade() {
  return (
    <main className="privacidade">
      <img src="/marca/logo-horizontal.png" alt="Essense Negócios Imobiliários" className="privacidade-logo" width={220} height={48} />
      <h1>Política de Privacidade</h1>
      <p className="muted">Essense Imóveis · Atendimento pelo WhatsApp · Atualizada em {ATUALIZADO}</p>

      <h2>1. Quem somos</h2>
      <p>
        A Essense Imóveis atende clientes e interessados pelo WhatsApp com a ajuda de um assistente virtual, que responde dúvidas sobre
        locação e encaminha pedidos para a nossa equipe. Esta política explica quais dados tratamos nesse atendimento e por quê, de acordo
        com a Lei Geral de Proteção de Dados (Lei nº 13.709/2018 – LGPD).
      </p>

      <h2>2. Dados que tratamos</h2>
      <ul>
        <li>Número de telefone e nome de perfil do WhatsApp;</li>
        <li>Conteúdo das mensagens enviadas: textos, áudios (transcritos automaticamente) e imagens (descritas automaticamente);</li>
        <li>Nome completo e/ou CPF, quando você os informa para registrarmos um pedido;</li>
        <li>Resumo do pedido (por exemplo: 2ª via de boleto, manutenção, rescisão, interesse em alugar) e seu andamento.</li>
      </ul>

      <h2>3. Para que usamos</h2>
      <ul>
        <li>Responder suas dúvidas sobre locação;</li>
        <li>Registrar e dar andamento a pedidos que precisam de um atendente;</li>
        <li>Identificar o titular do contrato quando o pedido envolve um contrato existente;</li>
        <li>Melhorar a qualidade do atendimento.</li>
      </ul>
      <p>
        As bases legais são a execução de contrato e procedimentos preliminares (art. 7º, V, da LGPD) e o legítimo interesse em prestar um
        atendimento eficiente (art. 7º, IX). Não vendemos seus dados nem os usamos para publicidade de terceiros.
      </p>

      <h2>4. Com quem compartilhamos</h2>
      <p>Usamos fornecedores que processam os dados apenas para operar o atendimento:</p>
      <ul>
        <li><b>Meta (WhatsApp Business Platform)</b>, para envio e recebimento das mensagens;</li>
        <li><b>n8n</b>, plataforma de automação onde o assistente funciona e os pedidos são registrados;</li>
        <li><b>OpenAI</b>, modelo de inteligência artificial que gera as respostas, transcreve áudios e descreve imagens;</li>
        <li><b>Vercel</b>, hospedagem do portal interno usado pela nossa equipe.</li>
      </ul>
      <p>Alguns desses fornecedores podem armazenar dados fora do Brasil, com as salvaguardas previstas na LGPD.</p>

      <h2>5. Por quanto tempo guardamos</h2>
      <p>
        O histórico recente da conversa é usado pelo assistente apenas para manter o contexto. Os pedidos registrados ficam guardados
        enquanto forem necessários para o atendimento e para cumprir obrigações legais e contratuais; depois são excluídos ou anonimizados.
      </p>

      <h2>6. Seus direitos</h2>
      <p>
        Você pode pedir a confirmação do tratamento, o acesso, a correção, a anonimização ou a exclusão dos seus dados, além de informações
        sobre o compartilhamento, a qualquer momento.
      </p>

      <h2>7. Como falar com a gente</h2>
      <p>
        Envie sua solicitação pelo próprio WhatsApp de atendimento da Essense Imóveis, escrevendo “privacidade” ou “excluir meus dados”.
        Um atendente vai responder pelo mesmo canal.
      </p>

      <h2>8. Segurança</h2>
      <p>
        Usamos conexões criptografadas, acesso restrito por senha ao portal interno e fornecedores com práticas reconhecidas de segurança.
      </p>

      <h2>9. Alterações</h2>
      <p>Esta política pode ser atualizada. A data no topo indica a versão mais recente.</p>
    </main>
  );
}
