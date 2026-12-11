# Checklist de lançamento da Só Casas

Última actualização em 7 de Dezembro de 2026. Primeira versão para compra, venda e arrendamento mensal em Maputo. O original está em `master`. O ramo deste ensaio é `codex/preparacao-lancamento`.

| Etapa | Resultado | Evidência |
| --- | --- | --- |
| [x] Venda | O proprietário define o preço total em MT. O interessado pesquisa e envia um contacto. | [Verificação da venda](https://github.com/phenomenalai258/-real-estate-prod/actions/runs/47684611970). A migração foi ensaiada com renda e caução existentes. |
| [x] Arrendamento | Duas submissões simultâneas criam uma candidatura. A decisão pode ser repetida. Um segundo interessado vê apenas o seu pedido recusado. Contrato e pagamento continuam separados. | Integração com PostgreSQL 16 e PostGIS, incluindo pesquisa, carteira do proprietário e favoritos. |
| [x] Administração | Em `/admin`, o operador vê contagens de proprietários, interessados e contactos, e percorre os anúncios. Suspender e levantar a suspensão exige motivo. A base guarda o operador, a data e a decisão. | Testes de grupo assinado, isolamento, decisões repetidas, candidatura bloqueada e retirada pelo proprietário. O grupo reservado é `socasas-admin`. |
| [x] Interface móvel | Percurso inicial até ao resultado, preço em MT e modalidade correcta nas duas pesquisas. Anúncios sem classificação também abrem. | Dois testes Chromium a 390 × 844. A pesquisa usa respostas de ensaio. A integração verifica a base real separadamente. |
| [x] Protecção contra envios repetidos | Cada conta autenticada pode fazer até 10 tentativas de publicar anúncios e 30 de enviar candidaturas ou contactos por 15 minutos. | Teste do limite, tempo de espera e separação entre contas. Contadores por processo, adequados ao piloto numa única instância. |
| [x] Restauro local | Uma cópia lógica foi restaurada noutra base vazia, incluindo um registo de controlo, o PostGIS e as quatro migrações. | PostgreSQL 16, PostGIS 3.7. O ensaio do snapshot RDS continua pendente. |
| [x] Marco de integração | A bateria do marco de moderação passou no GitHub, incluindo as auditorias de dependências e a validação da configuração AWS. A pesquisa por bairro e a verificação de saúde têm cobertura adicional na revisão final. | [Execução do marco](https://github.com/phenomenalai258/-real-estate-prod/actions/runs/47761930114) · [Verificações da versão mais recente](https://github.com/phenomenalai258/-real-estate-prod/pull/4/checks). A bateria inclui 31 testes de servidor, 6 de cliente, integração PostGIS e 2 percursos de navegador. |
| [x] Fundação AWS de ensaio | Cognito, grupo de moderação, bucket S3 privado, distribuição de imagens desactivada e perfil da API criados em eu-north-1. | Stack socasas-staging-foundation em CREATE_COMPLETE. Login SRP e assinatura do token confirmados com proprietário sintético, removido no fim. Confirmados os quatro bloqueios de acesso público no S3. |
| [ ] Ensaio privado AWS | Verificar contas, fotografias e recuperação usando os serviços reais. | Acesso renovado em 7 de Dezembro. Plano gratuito activo com 100 USD disponíveis e fim previsto em 6 de Junho de 2027. A configuração aponta para `eu-north-1`. |
| [ ] Lançamento público | Domínio, suporte, custos e autorização final. | Executar novamente a bateria completa sobre a versão exacta a publicar. |

**Ensaio de 8 de Dezembro de 2026.** A instalação 2 do Amplify terminou com sucesso. O site privado consultou a base de dados através da API e devolveu `ready` no navegador. A pesquisa de Maputo abriu com zero imóveis. O site pediu autenticação ao visitante sem credenciais, a API recusou pedidos sem assinatura e a administração exigiu uma sessão. As quatro migrações estão aplicadas. A permissão temporária de instalação foi retirada.

**Próximo passo.** Confirmar recuperação por email e restauro de uma cópia RDS isolada antes de abrir ao público. Rever consumo e encerramento no fim dos sete dias autorizados.

## Ensaio privado e publicação

1. Renovar o acesso ao projecto AWS. Consultar o plano e os serviços existentes. Apresentar a estimativa completa e obter aprovação antes de criar recursos com custo.
2. Montar um ambiente de ensaio com acesso restrito. Usar uma base separada, aplicar as migrações e criar o grupo de moderação através do modelo de infraestrutura. Atribuir o grupo apenas ao operador escolhido.
3. Com dois proprietários e dois interessados de teste, verificar confirmação de email, recuperação e início de sessão. Publicar uma venda e um arrendamento com fotos reais, pesquisar por bairro, enviar pedidos, aprovar e recusar. Confirmar no telemóvel a entrega de fotografias após terminar a sessão.
4. Configurar a verificação do balanceador em `/ready` e testar a resposta quando a base fica indisponível. Verificar administração com e sem o grupo, retirada e suspensão, logs sem dados de contacto e alertas. Ensaiar uma cópia RDS restaurada numa base separada. Comparar anúncios, candidaturas e histórico de moderação da cópia.
5. Rever domínio, HTTPS, privacidade, termos e contacto de suporte na versão de ensaio. M-Pesa e arrendamento por noite ficam para uma fase posterior.
6. Antes da abertura, rever alertas, confirmar cópia recuperável e identificar a versão anterior da aplicação. Repetir a integração e os testes de navegador, mostrar o resultado ao proprietário do projecto e aguardar aprovação. Em caso de falha, interromper novas escritas, preservar os dados e avaliar a reposição em ambiente separado.

## Estimativa de alojamento

Cenário de referência em Estocolmo, 730 horas num mês, sem créditos, descontos ou impostos. Uma API Linux t3.small com 20 GB, RDS PostgreSQL db.t4g.micro numa zona com 20 GB, balanceador público com utilização média de 0,1 LCU e três endereços IPv4 públicos (dois do balanceador e um na instância com entrada limitada ao balanceador). O preço da casa é definido em cada anúncio e é independente deste cálculo.

| Componente | USD/mês |
| --- | ---: |
| EC2 e disco gp3 | 17,44 |
| RDS e armazenamento gp3 | 14,08 |
| Balanceador e utilização | 18,03 |
| Três endereços IPv4 | 10,95 |
| **Subtotal de infraestrutura** | **60,50** |

Acrescem o site no Amplify, imagens e transferência S3/CloudFront, autenticação e email conforme utilização, logs, backups adicionais, DNS, domínio e eventuais impostos. Uma rede com NAT ou endpoints privados exige outro cálculo. Para o ensaio proponho uma janela curta, seguida de revisão dos recursos e dos custos residuais de armazenamento. Confirmar o orçamento total e o plano activo antes de contratar alojamento.

Fontes públicas da região consultadas no cálculo de 7 de Dezembro. [EC2](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AmazonEC2/current/eu-north-1/index.csv) · [RDS](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AmazonRDS/current/eu-north-1/index.csv) · [Balanceamento](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AWSELB/current/eu-north-1/index.csv) · [IPv4](https://aws.amazon.com/vpc/pricing/).

Consulta de 7 de Dezembro de 2026 em eu-north-1: nenhuma instância EC2, base RDS, aplicação Amplify ou balanceador ELBv2. Sete dias de infraestrutura no cenário acima representam cerca de 13,92 USD antes dos serviços adicionais. A duração efectiva depende do consumo e dos serviços elegíveis.

## Conta única para procurar e publicar

Cada conta pode mudar de actividade, incluindo contas antigas. Os pedidos e anúncios continuam associados ao mesmo identificador. Validação local em 8 de Dezembro: compilação TypeScript, 31 testes de servidor e 6 de cliente aprovados. A cobertura inclui a mudança nos dois sentidos e a recusa do modo administrativo.

## Ensaio integrado de venda e arrendamento

- [x] Versão 4092db4 instalada no Amplify privado. Bateria completa aprovada no [GitHub](https://github.com/phenomenalai258/-real-estate-prod/actions/runs/48114211203).
- [x] Duas contas fictícias entraram no Cognito e utilizaram a actividade oposta à escolhida no registo. Foram eliminadas do Cognito no fim do teste.
- [x] Dois anúncios de ensaio, um de venda e outro de arrendamento, foram publicados pela API com duas fotografias cada. Pesquisa por bairro e modalidade, aprovação, recusa, visibilidade da resposta e isolamento entre proprietários passaram na AWS.
- [x] Confirmados bloqueio de administração para o interessado, suspensão e reposição dos anúncios. A aprovação não criou contrato. O navegador carregou a fotografia de capa do arrendamento e mostrou renda, caução e taxa de candidatura.
- [x] Capa, revisão antes de publicar, partilha, rascunho no dispositivo e requisitos de palavra-passe em português disponíveis na versão privada.
- [ ] Exercitar todo o formulário de publicação num telemóvel, incluindo recuperação do rascunho e alteração da capa.
- [ ] Confirmar recepção do código de recuperação numa caixa de teste e alteração da palavra-passe.
- [ ] Repor uma cópia RDS em ambiente isolado e comparar anúncios, pedidos e histórico. A AWS indica recuperação disponível e retenção de um dia. O restauro local anterior continua registado.
- [ ] Confirmar retirada dos dois anúncios fictícios antes da abertura. Rever domínio, suporte e autorização de publicação.

## Design para computador e telemóvel
- [x] Pesquisa na capa, colecções de venda e arrendamento, cartões, filtros e galeria. Navegação e estilos partilhados revistos.
- [x] Compilação local, TypeScript, ESLint e sete testes dos formulários. Revisão visual da capa e filtros a 390 e 1440 px no navegador integrado, sem API local.
- [x] Validado no ambiente privado com os anúncios e a conta activa. Testes de navegador configurados para 320, 390, 768, 1024 e 1440 px no GitHub. O Windows bloqueou o arranque local do Playwright.
- [ ] Substituir capas de baixa resolução e retirar os dez anúncios de demonstração antes do lançamento, com autorização.
- [x] GitHub Actions 48724345217 passou nas três áreas. O navegador testou venda, arrendamento e as cinco larguras com dados simulados.
- [x] Ajustados registo, painel, favoritos, publicação, candidaturas e administração. TypeScript e ESLint locais sem erros.
- [x] GitHub Actions 48724684519 passou. Na AWS, a página inicial apresentou oito capas, verificadas a 390 e 1440 px após percorrer a página. Corrigidos o tamanho dos títulos dos cartões, a inicial da conta e a ordem dos destaques.
- [x] Versão e9fafde validada no GitHub Actions 48725110850 e na AWS. Oito destaques carregados, dez anúncios publicados no painel, mudança de perfil e filtros a 320 px. Próximo passo: validar os formulários completos em dispositivo físico e substituir as capas de 160 px.
- [ ] Substituir as capas sem recriar os anúncios. Fotografias de Maputo seleccionadas e créditos registados em outputs/fotos-maputo-hd. O painel actual não aceita alterações às fotografias de imóveis publicados.
- [x] Implementada a troca de capa e das restantes fotografias no anúncio existente. Verificados os limites de ficheiro, a titularidade e edições concorrentes. Dez capas ilustrativas de Maputo preparadas.
- [ ] Instalar no servidor privado e guardar as dez capas com créditos nas descrições, após renovar a sessão AWS. Confirmar os mesmos dez anúncios publicados.
