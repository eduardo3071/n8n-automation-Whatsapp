export default function ErroApi({ mensagem, titulo = 'Não consegui buscar os pedidos' }: { mensagem: string; titulo?: string }) {
  return (
    <div className="card erro-card" role="alert">
      <h2>{titulo}</h2>
      <p>{mensagem}</p>
      <p className="muted">
        Confira se o workflow <b>API Portal da Equipe Essense</b> está publicado no n8n e se o token na Vercel é o mesmo da credencial
        <b> Portal Equipe API</b>.
      </p>
    </div>
  );
}
