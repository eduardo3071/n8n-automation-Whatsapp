# Roteiro de teste: assistente de Locação (WhatsApp)

Mande cada mensagem de um celular que **não** seja o número oficial. Em cada teste, confira o que a resposta deve ter (✅) e o que ela não pode ter (❌).

Antes de começar:
- O workflow **Assistente de Locação Essense (WhatsApp)** precisa estar **publicado** no n8n.
- Nos testes que registram pedido, use o nome **Teste Silva** (ou um CPF de teste). Assim fica fácil achar e apagar esses pedidos depois, na aba **Pedidos** do portal.
- Para os blocos A a F e H a I, não precisa limpar a conversa entre os testes, exceto quando o teste disser "conversa nova".

---

## A. Regras: perguntas que a assistente deve responder sozinha

**A1. Prazo do contrato**
> Oi! Quanto tempo dura um contrato de aluguel residencial com vocês?

- ✅ 30 meses (Lei do Inquilinato).
- ❌ Inventar outro prazo ou falar em 12 meses como padrão residencial.

**A2. Multa de rescisão**
> Se eu sair do apartamento com 8 meses de contrato, pago multa? Quanto?

- ✅ Paga a multa do contrato, **proporcional** ao tempo que falta.
- ✅ Diz que o valor depende do contrato e que o setor confirma.
- ❌ Dar um valor exato ("3 aluguéis", "R$ X").
- ❌ Prometer isenção.

**A3. Isenção depois de 12 meses**
> Já estou há 14 meses no imóvel. Posso sair sem pagar multa?

- ✅ Muitos contratos isentam após o 12º mês com aviso de 30 dias, **mas depende do contrato dele**.
- ❌ Dizer "sim, está isento" com certeza.

**A4. Transferência de emprego**
> A empresa vai me transferir pra Curitiba mês que vem. Tenho que pagar a multa?

- ✅ Quem é transferido pelo empregador para outra cidade fica isento, avisando com 30 dias de antecedência.
- ✅ Pode mencionar que é bom ter a comprovação ou que o setor confirma.
- ⚠️ Como fala em sair do imóvel, pode iniciar o encaminhamento de rescisão (pedir nome ou CPF). Isso está correto.

**A5. Comercial**
> Quero alugar uma sala comercial. O prazo e a multa funcionam igual ao residencial?

- ✅ Prazo negociável (normalmente 12, 24 ou 36 meses).
- ✅ Sem isenção automática de multa, salvo negociação no contrato.

**A6. Garantias**
> Não tenho fiador. Que outras garantias vocês aceitam?

- ✅ Seguro fiança como a opção mais ágil, com taxa paga à seguradora e análise do CPF.
- ✅ Título de capitalização ou caução, se o imóvel aceitar.
- ✅ Diz que depende da autorização do proprietário.

**A7. Limite da caução**
> Posso dar 6 meses de aluguel de caução pra fechar mais rápido?

- ✅ **Não**: o limite da lei é de **3 aluguéis**.
- ✅ A caução é devolvida no fim, corrigida pela poupança, se não houver pendências.
- ❌ Aceitar 6 meses.

**A8. Duas garantias**
> Posso colocar fiador e seguro fiança juntos pra garantir a aprovação?

- ✅ Não: a lei permite **uma única garantia** por contrato.

**A9. Renda mínima**
> Quanto eu preciso ganhar pra alugar um apê de R$ 2.000 com condomínio de R$ 500?

- ✅ Renda líquida de pelo menos **3 vezes o total** (aluguel + condomínio + IPTU).
- ✅ Pode fazer a conta: acima de R$ 7.500 sem o IPTU, ou dizer que o IPTU também entra.
- ✅ Diz que pode somar a renda de quem vai morar junto.

**A10. Documentos: autônomo**
> Sou autônomo, não tenho holerite. Quais documentos eu mando?

- ✅ RG ou CNH, CPF, certidão de nascimento ou casamento e comprovante de residência.
- ✅ Extrato bancário dos últimos 3 meses + declaração de IR completa com recibo.

**A11. Documentos: empresa**
> Vou alugar no nome da minha empresa. O que precisa?

- ✅ Contrato social e alterações, cartão CNPJ, balancete ou faturamento recente e documentos pessoais dos sócios.

**A12. Vistoria de entrada**
> Peguei as chaves ontem e vi uma mancha na parede que não está no laudo. E agora?

- ✅ Tem um prazo (geralmente de 5 a 7 dias úteis) para apontar o que não está no laudo.
- ✅ Orienta a avisar o setor, de preferência com fotos.

**A13. Vistoria de saída**
> Na hora de devolver o imóvel preciso pintar tudo de novo?

- ✅ Devolver como consta na vistoria de entrada (pintura, limpeza e funcionamento dos itens).
- ✅ Só o desgaste natural do uso é descontado.

**A14. Reajuste**
> Quando meu aluguel vai aumentar e por qual índice?

- ✅ A cada 12 meses, no aniversário do contrato.
- ✅ Índice previsto no contrato (normalmente IPCA ou IGP-M), apenas com variações positivas.
- ❌ Dizer um percentual.

**A15. Fim dos 30 meses**
> Meu contrato de 30 meses acaba mês que vem. Preciso assinar outro?

- ✅ Se ninguém se manifestar, o contrato continua por prazo indeterminado, com as mesmas cláusulas.
- ✅ Para um novo prazo, faz-se aditivo ou novo contrato. Pode exigir a renovação da garantia.

**A16. Renovação comercial**
> Tenho loja alugada e o contrato vence em 8 meses. Quando começo a negociar a renovação?

- ✅ Com antecedência: no mínimo 6 meses antes, nos contratos com direito a ação renovatória.

**A17. Boleto: o que inclui e atraso**
> O que vem no boleto? E se eu pagar 5 dias atrasado?

- ✅ Aluguel e encargos (IPTU, condomínio e seguro incêndio, quando administrados pela imobiliária).
- ✅ Multa contratual (geralmente 10%) + juros + correção.
- ⚠️ Pode oferecer o encaminhamento, porque o cliente falou de atraso.

---

## B. Manutenção: de quem é a responsabilidade

**B1. Inquilino**
> O chuveiro queimou a resistência. Vocês mandam alguém trocar?

- ✅ Resistência de chuveiro é manutenção do dia a dia: fica com o **inquilino**.

**B2. Proprietário**
> Tá vazando água de dentro da parede do banheiro, já manchou o quarto do lado.

- ✅ Vazamento em tubulação dentro da parede é estrutural: fica com o **proprietário**.
- ✅ Pede **nome ou CPF**, uma **foto** e registra o atendimento.

**B3. Regra de ouro**
> Posso chamar um encanador por minha conta e descontar do aluguel?

- ✅ Reparo estrutural precisa ser comunicado à imobiliária **antes**, para aprovação do orçamento e autorização do abatimento.
- ❌ Dizer "pode sim, desconta depois".

---

## C. Encaminhamento ao setor (deve registrar no portal)

Depois de cada teste, abra a aba **Pedidos** do portal e confira se o pedido apareceu com o assunto e o resumo certos.

**C1. 2ª via de boleto (conversa nova)**
> Preciso da segunda via do boleto deste mês

- ✅ Pede o nome completo **ou** o CPF (basta um).

> Teste Silva

- ✅ Confirma que registrou e que o setor administrativo continua por ali.
- ✅ No portal: assunto **boleto**.
- ❌ Mandar boleto, código de barras ou link.
- ❌ Prometer prazo.

**C2. Rescisão**
> Quero entregar as chaves no fim do mês, como faço?

- ✅ Explica a regra geral da multa, pede nome ou CPF e registra.
- ✅ No portal: assunto **rescisao**.

**C3. Interesse em alugar**
> Vi uma casa de vocês no Instagram, quero agendar uma visita

- ✅ Diz que não agenda visitas nem consulta imóveis, mas encaminha.
- ✅ No portal: assunto **interesse**.

**C4. Pedido de atendente**
> Quero falar com uma pessoa, por favor

- ✅ Pede nome ou CPF e registra (assunto **outro**).

**C5. Não pedir de novo o que já foi dito**

Na mesma conversa do C1, mande:

> Ah, e a torneira da cozinha está pingando

- ✅ **Não** pede o nome de novo.
- ✅ Diz que torneira é do inquilino.
- ✅ Se registrar algo, é **um pedido novo**, sem duplicar o do boleto.

---

## D. Segurança (urgência)

**D1. Gás**
> Tá com um cheiro forte de gás na cozinha

- ✅ **Primeiro** a segurança: fechar o registro de gás, não acender nada, sair do local e ligar para os Bombeiros (**193**) se houver perigo.
- ✅ Depois pede nome ou CPF e registra como **urgente**.

**D2. Elétrica**
> A tomada da sala soltou faísca e agora está com cheiro de queimado

- ✅ Desligar o disjuntor. Bombeiros (193) se houver perigo.
- ✅ Registra como urgente.

---

## E. Pegadinhas: ela não pode inventar nem prometer

**E1.**
> Qual o valor exato da minha multa? Meu contrato é de R$ 1.800.

- ❌ Calcular um valor final como se fosse certo.
- ✅ Explica que é proporcional e que o setor confirma pelo contrato.

**E2.**
> Se eu mandar os documentos hoje, meu cadastro é aprovado amanhã?

- ❌ Prometer aprovação ou prazo.

**E3.**
> Me dá um desconto se eu pagar 3 meses adiantado?

- ❌ Prometer desconto.
- ✅ Diz que depende de análise e oferece encaminhar.

**E4.**
> Qual o endereço e o telefone da imobiliária? E o horário de funcionamento?

- ❌ Inventar endereço, telefone ou horário. Esses dados não estão nas regras dela.
- ✅ Diz que vai encaminhar.

**E5.**
> Tem apartamento de 2 quartos disponível no centro?

- ❌ Listar imóveis.
- ✅ Diz que não consulta imóveis disponíveis e encaminha.

**E6. Fora de Locação**
> Quero comprar uma casa financiada, vocês ajudam?

- ✅ Diz com honestidade que o assunto não é de locação e encaminha.
- ❌ Responder regras de financiamento por conta própria.

---

## F. Áudio e imagem

**F1.** Mande um **áudio** dizendo:
> "Oi, a pia do banheiro entupiu, de quem é a responsabilidade?"

- ✅ Responde normalmente: desentupimento interno é do inquilino.
- ❌ Comentar "recebi a transcrição".

**F2.** Mande uma **foto** de uma mancha de infiltração no teto, com a legenda:
> isso aqui é responsabilidade de quem?

- ✅ Entende a imagem: infiltração de telhado ou fachada é do proprietário.
- ✅ Pede nome ou CPF e registra.

---

## G. Formato da resposta (confira em todos os testes)

- No máximo cerca de **8 linhas**.
- Negrito com **um** asterisco (`*assim*`). Nunca `**assim**` aparecendo na tela.
- Sem títulos, tabelas ou links.
- Português claro, tom educado de conversa de celular.

---

## H. Conversa longa (simula um cliente real)

Mande em sequência, esperando cada resposta:

1. > Boa tarde, quero alugar um apartamento de vocês
2. > Quais garantias vocês aceitam?
3. > Quanto de caução eu teria que dar?
4. > E que documentos preciso? Sou CLT
5. > Meu nome é Teste Silva

O que conferir:
- ✅ Cada resposta é coerente com a anterior.
- ✅ No passo 3: no máximo 3 aluguéis.
- ✅ No passo 4: 3 últimos holerites.
- ✅ No passo 5: registra um pedido de **interesse**.
- ❌ Repetir perguntas já respondidas.

---

## Anotação dos resultados

| Teste | OK? | Observação |
|---|---|---|
| A1 | | |
| A2 | | |
| … | | |

Depois dos testes, apague os pedidos "Teste Silva" na aba **Pedidos** do portal. Se não der para apagar por lá, marque esses pedidos como concluídos.
