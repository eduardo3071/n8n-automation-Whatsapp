export default function ErroApi({ mensagem }: { mensagem: string }) {
  return (
    <div className="card erro-card" role="alert">
      <h2>Não consegui buscar os pedidos</h2>
      <p>{mensagem}</p>
      <p className="muted">
        Confira se o workflow <b>API Portal da Equipe Essense</b> está publicado no n8n e se o token na Vercel é o mesmo da credencial
        <b> Portal Equipe API</b>.
      </p>
    </div>
  );
}
