import type { Metadata } from 'next';
import Organizacao from '@/components/Organizacao';
import ErroApi from '@/components/ErroApi';
import { lerOrganizacao, modoDemonstracao } from '@/lib/n8n';
import { montarSecoes } from '@/lib/organizacao';

export const metadata: Metadata = { title: 'Organização' };
export const dynamic = 'force-dynamic';

export default async function OrganizacaoPage() {
  let erro = '';
  let registros: Awaited<ReturnType<typeof lerOrganizacao>> = [];
  try {
    registros = await lerOrganizacao();
  } catch (e) {
    erro = e instanceof Error ? e.message : 'Erro ao carregar.';
  }
  return (
    <div className="pilha">
      <header>
        <h1>Organização da Essense</h1>
        <p className="muted">
          Quem cuida de quê, ramais, para onde encaminhar cada cliente, régua de cobrança, taxas e horários. A coordenação edita aqui e toda a equipe consulta.
        </p>
      </header>
      {erro ? <ErroApi titulo="Não consegui carregar a organização" mensagem={erro} /> : <Organizacao inicial={montarSecoes(registros)} demonstracao={modoDemonstracao} />}
    </div>
  );
}
