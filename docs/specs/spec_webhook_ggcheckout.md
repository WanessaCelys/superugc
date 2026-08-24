# Feature Spec: Integração ggcheckout, Controle de Status e Reativação

Esta especificação define o comportamento do backend e banco de dados para gerenciar o faturamento dos usuários, transições de status da assinatura de forma a bloquear imediatamente acessos inadimplentes, e a flexibilidade comercial do Super UGC SaaS.

---

## 1. Máquina de Estados de Acesso do Usuário (Subscription State Machine)

O perfil do usuário no banco de dados (`profiles`) possuirá a coluna `status` e a data de validade do acesso (`access_expires_at`). Os estados possíveis de acesso do usuário são:

```
                  ┌──────────────────────┐
                  │       Gratuito       │ (Visitante ou Novo Cadastro)
                  └──────────┬───────────┘
                             │ Compra Aprovada / Nova Assinatura
                             ▼
                  ┌──────────────────────┐
                  │       Premium        │ (Acesso Total Liberado)
                  └──────────┬───────────┘
                             │ Assinatura Cancelada, Expirada
                             │ ou Falha na Cobrança
                             ▼
                  ┌──────────────────────┐
                  │       Expirado       │ (Bloqueado / Tela de Reativação Ativa)
                  └──────────────────────┘
```

### Detalhamento dos Estados:

1. **`Gratuito`:** Perfil padrão de visitante cadastrado sem compra ativa. Visualiza mídias premium com desfoque (blur) e não consegue copiar prompts premium.
2. **`Premium`:** Acesso total liberado. Visualiza imagens e vídeos originais limpos e pode copiar qualquer prompt.
3. **`Expirado`:** Ativado quando a assinatura expira ou quando o pagamento automático de renovação falha (ex: cartão sem limite).
   * **Comportamento do Site:** O acesso volta a ser bloqueado imediatamente com Blur. Ao tentar interagir com qualquer recurso premium, exibe uma tela amigável explicando que o acesso expirou e orientando-o a atualizar os dados de pagamento.

---

## 2. Eventos de Webhook ggcheckout (Tratamento no Backend)

O endpoint `/api/v1/ggcheckout-webhook` receberá payloads JSON contendo o e-mail do comprador, o ID da transação e o tipo do evento.

| Evento ggcheckout | Ação no Banco de Dados | Novo Status |
| :--- | :--- | :--- |
| `compra_aprovada` / `assinatura_ativa` | Define `access_expires_at` para a data da próxima cobrança (D+30 para mensal, D+90 para trimestral, D+365 para anual). | `Premium` |
| `cobranca_falhou` / `tentativa_renovacao_falhou` | Remove o acesso premium imediatamente. Define `access_expires_at = null`. | `Expirado` |
| `assinatura_cancelada` / `assinatura_expirada` | Remove o acesso premium de imediato. | `Expirado` |
| `reembolso` / `chargeback` | Remove o acesso premium imediatamente. | `Expirado` |

---

## 3. Flexibilidade de Modelo Comercial (Assinatura vs. Acesso Vitalício)

Para permitir alterar o modelo de negócios de assinatura para acesso vitalício de taxa única (Lifetime) sem quebrar o código do sistema:

1. **Variável de Configuração Global (`BILLING_MODE`):**
   * Configurada no banco de dados ou no arquivo de regras como `"subscription"` ou `"lifetime"`.
2. **Regra de Verificação de Acesso Premium no Backend:**
   ```python
   def check_user_premium_access(user_profile):
       if BILLING_MODE == "lifetime":
           # No modelo vitalício, basta que o status seja 'Premium'
           return user_profile.status == "Premium"
       else:
           # No modelo de assinatura, verifica se o status é Premium e se o prazo não expirou
           current_time = get_current_time()
           is_valid_date = user_profile.access_expires_at > current_time
           return user_profile.status == "Premium" and is_valid_date
   ```

---

## 4. Requisitos de Reativação de Clientes
* **Tela de Bloqueio por Expiração:**
  * O modal exibirá: *"Sua assinatura expirou. Clique no botão abaixo para atualizar seus dados de pagamento e restabelecer seu acesso ilimitado à biblioteca."*
  * O botão direcionará o usuário para a página de vendas da ggcheckout com o e-mail do usuário pré-preenchido como parâmetro da URL (ex: `https://ggcheckout.com/checkout/id?email=user@email.com`) para que ele precise apenas confirmar e reativar em segundos.
