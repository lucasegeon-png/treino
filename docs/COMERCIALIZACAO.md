# O que falta para comercializar o FitTrack

Estado em dezembro de 2026. Hoje o app é um PWA pessoal: funciona offline, instala pelo navegador e guarda tudo no próprio aparelho. Para vender, os itens abaixo precisam ser resolvidos, na ordem em que aparecem.

## 1. Bloqueios (sem isso não dá para vender)

### GIFs dos exercícios
- Os GIFs vêm do site Gif do Treino, que diz "todos os direitos reservados". O app só aponta para o endereço deles, mas usar isso num produto pago sem autorização é risco jurídico real, além de depender de um site de terceiros que pode mudar ou bloquear o acesso.
- Saídas possíveis:
  - pedir licença comercial por escrito ao Gif do Treino;
  - licenciar um banco de mídia de exercícios com uso comercial explícito;
  - produzir mídia própria (vídeos curtos ou animações) e ser dono dela.
- As ilustrações em `ex/` (Workout Guide / Everkinetic) são CC BY-SA 4.0: podem ser usadas comercialmente, desde que haja crédito visível e que versões alteradas delas sejam distribuídas com a mesma licença. Isso vale para as imagens, não para o código do app.

### Nome e marca
- "FitTrack" já é usado por outras empresas do ramo fitness (por exemplo, balanças inteligentes). Antes de investir em marca, pesquise no INPI e nas lojas e, se houver conflito, escolha outro nome.

### Conteúdo pessoal no código
- O plano padrão de 5 dias, os exemplos e a saudação foram feitos para o Lucas. Um produto precisa de onboarding que monte o plano a partir do objetivo, nível e equipamento de cada pessoa, ou de uma biblioteca de planos prontos.

## 2. Produto

### Contas e nuvem
- Hoje os dados ficam só no `localStorage` do aparelho. Se a pessoa trocar de celular ou limpar o navegador, perde tudo (o backup manual ajuda, mas não basta para um produto).
- Precisa de: login (e-mail ou Google/Apple), sincronização na nuvem e recuperação de conta. Supabase ou Firebase resolvem isso com plano gratuito no início; ambos exigem criar conta e, com volume, têm custo mensal.

### Pagamento
- Modelos comuns no mercado (Hevy, Strong): grátis com limite de rotinas ou de histórico, e assinatura mensal ou anual para recursos avançados (gráficos, planos ilimitados, exportação).
- Dentro das lojas, a venda de recursos digitais precisa passar pelo sistema de pagamento da loja, que fica com uma comissão. Fora das lojas (só PWA), dá para usar Stripe ou Mercado Pago.

## 3. Distribuição

| Caminho | Como | Custo e esforço |
|---|---|---|
| Só PWA | Site no GitHub Pages ou domínio próprio; a pessoa instala pelo navegador | Grátis; menos visibilidade, sem loja |
| Google Play | Empacotar o PWA como TWA (PWABuilder ou Bubblewrap) | Conta de desenvolvedor com taxa única; pouco código novo |
| App Store (iPhone) | Empacotar com Capacitor e publicar via Xcode | Programa de desenvolvedor Apple com anuidade; precisa de um Mac; a Apple costuma recusar apps que são só um site embrulhado, então o app precisa ter recursos nativos ou experiência própria |

Confira os valores atuais das contas de desenvolvedor antes de decidir; eles mudam.

## 4. Jurídico e confiança
- **Política de privacidade e termos de uso**, exigidos pelas duas lojas.
- **LGPD**: dados de treino e peso corporal podem ser tratados como dados de saúde. Com login e nuvem, é preciso dizer o que é coletado, para quê, onde fica e como a pessoa apaga a conta.
- **Aviso de saúde**: o app não substitui orientação de profissional de educação física ou médico. Mostrar no onboarding.
- **Licenças de terceiros**: manter a página de créditos (Lucide ISC, fontes OFL, ilustrações CC BY-SA).

## 5. Qualidade antes de lançar
- Testar em iPhone e Android reais, incluindo instalação, uso offline e atualização de versão.
- Coletar erros e métricas de uso com ferramenta que respeite a LGPD.
- Fazer um beta fechado com 10 a 20 pessoas antes de cobrar.

## Riscos, resumidos
1. GIFs sem licença comercial: maior risco jurídico.
2. Perda de dados sem nuvem: maior risco de avaliação ruim.
3. Nome possivelmente já registrado.
4. Recusa na App Store se o app parecer só um site.
5. Mercado concorrido (Hevy, Strong e outros têm plano grátis forte); o diferencial precisa ser claro, por exemplo o foco em estabilidade lombar e o visual próprio.
