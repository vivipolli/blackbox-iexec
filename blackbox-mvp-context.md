Blackbox - “Keeping security rules off-chain without centralization."
BlackBox is a confidential security oracle that enforces transfer and withdrawal rules without exposing security logic on-chain. **Primary use case: CeFi and exchanges** — gate withdrawals with private risk rules so stolen hot-wallet or operator keys cannot drain funds; see [CEFI_USE_CASE.md](CEFI_USE_CASE.md). Transfer and withdrawal are the gated actions.

O problema (1 slide)

Smart contracts não conseguem guardar segredos.

Qualquer regra de segurança on-chain:

fica pública

pode ser simulada

é facilmente contornada por atacantes

Backends privados resolvem isso, mas:

centralizam confiança

não são verificáveis

quebram o modelo Web3

Hoje, protocolos precisam escolher entre segurança ou descentralização.

A solução

BlackBox usa iExec Confidential Computing para executar regras privadas de segurança dentro de um Trusted Execution Environment (TEE).

As regras nunca ficam on-chain

O protocolo não vê a lógica

Apenas o resultado verificável é publicado

O contrato só aplica decisões

Caso de uso demonstrado (MVP)

Confidential Transfer Control for DeFi

Antes de permitir uma **transferência** (ou saque):

o protocolo executa a análise de risco via iExec (protect data, grant access, process no TEE) e atualiza o contrato com a decisão

o usuário só vê o resultado (allowed / limit / block) e assina **uma** transação de transferência se permitido

o contrato aplica limites ou bloqueios com base na decisão

Nenhuma regra sensível é exposta. O usuário não aprova múltiplas etapas de iExec; o protocolo faz isso de baixo dos panos.

Por que iExec é essencial

Without iExec, security rules must be either public on-chain or centralized off-chain.

iExec é o único meio de:

manter regras privadas

executar de forma verificável

sem backend centralizado

Diferencial

Privacy of decision logic, not just data.

2️⃣ ARQUITETURA BÁSICA DO APP

Agora o mapa técnico real, sem buzzwords.

🔧 Visão geral
User solicita transferência no Frontend
 ↓
Protocol backend executa risk check (protect, grant, process iExec → iApp no TEE)
 ↓
Decision (ALLOW / LIMIT / BLOCK) armazenada no Smart Contract
 ↓
User vê resultado e assina **uma** tx de transferência se permitido
 ↓
Smart Contract enforces na transferência

🧱 Componentes detalhados
1️⃣ Frontend (React)

Função:

solicitar **transferência** (ou saque)

visualizar decisão atual do usuário (do contrato)

usuário assina apenas a tx de transferência; não dispara iExec

Não contém lógica sensível.

2️⃣ Smart Contract (EVM)

Responsabilidades:

armazenar decisão de risco (atualizada pelo oracle/protocolo)

aplicar regras na **transferência** (ou withdraw)

Exemplo:

mapping(address => RiskDecision) public decisions;

function withdraw(uint amount) {
    require(decisions[msg.sender] != BLOCK);
    require(amount <= maxAllowed(msg.sender));
}

📌 O contrato não sabe por quê, só o quê. A **transferência** (envio de valor carteira-a-carteira) é a ação principal gated; saque é um tipo de transferência.

3️⃣ iExec iApp (CORAÇÃO DO PROJETO)

Criado com iApp Generator.

Dentro do TEE:

regras privadas de segurança

heurísticas

thresholds

Inputs:

address (hash)

contexto (withdrawal)

timestamp

Outputs:

score (0–100)

decision (ALLOW / LIMIT / BLOCK)

⚠️ Esse código nunca fica público.

4️⃣ iExec DataProtector

Usado para:

proteger inputs

garantir que só o iApp autorizado acesse os dados

cumprir corretamente o uso do stack iExec (critério do hackathon)

5️⃣ Execução (assíncrona)

avaliação acontece antes da **transferência** (ou saque); o protocolo roda o risk check

resultado é reutilizado

usuário assina apenas uma tx de transferência; UX simples

3️⃣ REGRAS DE NEGÓIO — CLARAS E DEFENSÁVEIS

Isso é o que define maturidade.

🎯 Escopo funcional
O sistema FAZ

✅ Avalia risco de usuários para ações sensíveis
✅ Executa regras privadas fora do chain
✅ Retorna decisões verificáveis
✅ Permite enforcement on-chain

O sistema NÃO FAZ

❌ Não bloqueia swaps em tempo real
❌ Não analisa cada transação individual
❌ Não substitui auditoria
❌ Não promete impedir hacks

🔐 Modelo de decisão (exemplo)
Input
{
  "userHash": "0xabc...",
  "context": "withdrawal",
  "timestamp": 1700000000
}

Output
{
  "score": 78,
  "decision": "LIMIT"
}

📊 Política de risco (privada)
Score	Decision
0–40	ALLOW
41–70	LIMIT
71–100	BLOCK

Essa tabela não é pública.

🏦 Enforcement (on-chain)

A ação principal gated é **transferência** (envio de valor de uma carteira a outra); saque do protocolo é um tipo de transferência.

Decision	Ação
ALLOW	Transferência normal
LIMIT	Transferência com limite
BLOCK	Transferência bloqueada
🔁 Atualização de risco

decisões expiram

reavaliação periódica

permite bulk processing (bônus)