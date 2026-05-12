# Plano: Pagamentos Marketplace por Escola (Stripe Connect)

## Visão geral
Cada escola conecta sua própria conta Stripe (Connect Express). Alunos pagam via PIX ou cartão direto à escola, com taxa da plataforma (split). Admin de cada escola vê pagamentos aprovados e pendentes em tempo real via webhooks.

> **Importante:** O modelo marketplace com split exige Stripe Connect, que não é coberto pela integração nativa "seamless" do Lovable. Será usado o modo BYOK (`enable_stripe`) — você precisará fornecer sua chave secreta Stripe da plataforma (a conta-mãe do marketplace). Cada escola depois conecta a própria conta via onboarding Express (sem precisar de chave deles).

## Etapas

### 1. Banco de dados (migration)
Novas tabelas e colunas:
- `tenants`: adicionar `stripe_account_id`, `stripe_charges_enabled`, `stripe_payouts_enabled`, `stripe_onboarding_completed`, `platform_fee_percent` (default 5).
- `payments` (nova): `id`, `tenant_id`, `user_id`, `product_id`, `stripe_payment_intent_id`, `stripe_checkout_session_id`, `amount`, `currency`, `status` (pending/processing/succeeded/failed/refunded), `payment_method` (pix/card), `application_fee_amount`, `failure_reason`, `metadata jsonb`, `created_at`, `updated_at`.
- RLS: aluno vê seus próprios pagamentos; dono da escola e admin veem todos da sua escola.
- Realtime habilitado em `payments` e `tenants`.

### 2. Secrets necessários
- `STRIPE_SECRET_KEY` (chave da plataforma — conta-mãe do marketplace).
- `STRIPE_WEBHOOK_SECRET` (gerado após criar webhook no dashboard Stripe; será solicitado depois do deploy).

### 3. Edge functions (já existem `create-checkout-session` e `stripe-webhook` — refatorar)
- **`stripe-connect-onboarding`** (nova): cria/recupera Connect Express account da escola e retorna URL de onboarding (AccountLink). Apenas dono/admin.
- **`create-checkout-session`** (refatorar): cria Checkout Session com `payment_method_types: ['card']` para cartão e/ou Payment Intent com PIX. Inclui `payment_intent_data.application_fee_amount` e `transfer_data.destination = stripe_account_id` da escola. Cria registro `payments` com status `pending`.
- **`stripe-webhook`** (refatorar): valida assinatura, processa eventos:
  - `checkout.session.completed`, `payment_intent.succeeded` → atualiza `payments.status = 'succeeded'`, cria `subscription` se aplicável.
  - `payment_intent.payment_failed` → status `failed` + `failure_reason`.
  - `payment_intent.processing` (PIX aguardando) → `processing`.
  - `charge.refunded` → `refunded`.
  - `account.updated` (Connect) → atualiza `stripe_charges_enabled`, `stripe_payouts_enabled` no tenant.

### 4. Frontend

#### Onboarding da escola (`src/routes/billing.tsx` ou nova `src/routes/payments-setup.tsx`)
Card visível ao dono/admin mostrando status Connect:
- Se sem `stripe_account_id` → botão "Conectar conta de pagamentos" → chama edge function → redireciona para Stripe.
- Se `charges_enabled = false` → "Completar verificação" (novo AccountLink).
- Se OK → badge verde "Pronto para receber".

#### Checkout do aluno (`src/routes/billing.tsx`)
No clique "Assinar":
- Modal com escolha PIX ou Cartão.
- Cartão → Checkout Session redirect.
- PIX → Payment Intent com `payment_method_types: ['pix']`, exibir QR code retornado.
- Bloquear assinatura se escola não tem Connect ativo.

#### Painel de pagamentos (nova `src/routes/payments.tsx`)
Acessível a teacher (dono) e admin. Mostra:
- Cards: Total recebido, Pendentes, Falhados (último 30d).
- Tabela em tempo real (Supabase Realtime channel em `payments` filtrado por `tenant_id`):
  - Aluno, plano, valor, método (PIX/cartão), status com badge colorido, data.
  - Filtros por status; refresh automático ao receber evento.
- Link no dashboard.

### 5. Configuração Stripe (manual pelo usuário, instruções claras)
- Ativar Stripe Connect no dashboard.
- Ativar PIX como método de pagamento (Brasil).
- Criar webhook endpoint apontando para a função `stripe-webhook` com os eventos acima.

## Detalhes técnicos
- `application_fee_amount` calculado como `Math.round(amount * platform_fee_percent / 100)`.
- `transfer_data.destination` usa o `stripe_account_id` da escola — o dinheiro vai direto para ela.
- Realtime: `ALTER PUBLICATION supabase_realtime ADD TABLE public.payments, public.tenants;`
- Webhook é endpoint público (sem JWT) — `verify_jwt = false` em `supabase/config.toml`.

## Confirmação necessária
Confirma que posso prosseguir com **BYOK Stripe** (você fornecerá `STRIPE_SECRET_KEY` da plataforma) já que Connect/split não está disponível na integração nativa?