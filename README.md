# Dash de Homologações · Tecnoset (MVP)

Painel interativo dentro do Bitrix24 para um relatório gerencial de acompanhamento das homologações.
É HTML + JS puro com o BX24.js. Não tem backend, banco nem token guardado: o app lê o CRM com a permissão de quem abriu, então cada usuário só vê os negócios que já vê no CRM.

## Rodar local

```bash
npm start                     # http://localhost:3000
# fora do Bitrix abre em modo demonstração (dados fictícios): http://localhost:3000/?demo=1
ngrok http 3000
```

O `server.js` só existe porque o Bitrix abre o app com **POST**, e servidor estático comum não responde POST.

## Instalar no portal (grupotecnoset.bitrix24.com.br)

Aplicativos → Recursos do desenvolvedor → Outros → **Aplicativo local**:

- Tipo: servidor, com interface.
- Caminho do manipulador: `https://SEU-NGROK.ngrok-free.app/`
- Caminho de instalação inicial: `https://SEU-NGROK.ngrok-free.app/install.html`
- Texto do item de menu: `Homologações`
- Permissões (escopos): **crm** e **user**

Com o ngrok grátis, abra a URL uma vez direto no navegador e clique em "Visit Site", senão o aviso do ngrok aparece dentro do iframe.
A URL do ngrok muda a cada execução, então atualize os dois caminhos no app local quando ela mudar.

## Vercel

`vercel.json` + `api/` resolvem o POST do Bitrix: `/app` e `/install` passam por uma função que devolve o HTML; o resto (`app.js`, `style.css`) é estático.

- Caminho do manipulador: `https://SEU-PROJETO.vercel.app/app`
- Caminho de instalação inicial: `https://SEU-PROJETO.vercel.app/install`

## Produção (alternativa)

O app é 100% estático. Dá pra zipar a pasta `public/` e subir como **aplicativo local estático**: o próprio Bitrix hospeda, e não precisa de ngrok, Vercel nem servidor.

## Permissões e configurações (só administradores)

No menu, em **Administração**, aparecem duas telas para quem é administrador do Bitrix24:

- **Permissões**: por pessoa, quais páginas ela vê (Visão geral, Em andamento, Vencidas, Concluídas, Calendário), se vê os **valores em R$** e se pode **exportar**. Quem não está na lista segue "Todos os outros usuários". O olho de cada linha mostra o painel como aquela pessoa, já com as alterações não salvas.
- **Configurações**: dias para "Próximo do vencimento" (padrão 15, igual ao campo do Bitrix), página inicial, janela da tendência e linhas por tabela (estes três valem para quem não escolheu outra opção no navegador).

Onde fica salvo: `app.option` do aplicativo, chaves `dashAcl` e `dashSettings` (JSON). Todo usuário lê; só administrador grava (o Bitrix recusa `app.option.set` de quem não é). No modo demonstração fica no `localStorage`.

Importante: isto **só esconde** páginas e informações do painel. Os negócios continuam vindo com a permissão de CRM de quem abriu. Sem a permissão de valores, o app nem pede o campo `OPPORTUNITY`. Se não conseguir ler as permissões, o painel não abre (não libera tudo por engano).

Métodos usados: `user.current`, `user.admin`, `app.option.get`, `app.option.set`, `user.search` (adicionar pessoa).

## Regras de cálculo (validar com o cliente)

| Item | Regra |
|---|---|
| Homologação | 1 negócio com **Data de Início da Homologação** preenchida, em qualquer pipeline (hoje só o 121 "Testes") |
| Concluída | Resultado = Aprovada ou Não Aprovada |
| Vencida | Resultado = Sem Retorno/Vencida (o fluxo 2671 grava no D-0) **ou** passou da Data Limite sem resultado |
| Próxima do vencimento | 0 a 15 dias para a Data Limite (`CFG.PROXIMO_DIAS`) |
| Em dia | mais de 15 dias |
| Aguardando prazo | tem início, mas ainda não tem Data Limite (GC não aprovou) |
| Encerrada sem resultado | negócio em etapa final (ganho/perdido) sem resultado |
| Resultado positivo | aprovadas ÷ todas com resultado (inclui Sem Retorno/Vencida) |
| Tempo médio em aberto | média de (hoje − início) das não concluídas |
| Data do resultado | último comentário "Próxima ação comercial…" que o fluxo 2671 grava na timeline quando o Resultado entra (`crm.timeline.comment.list`, em lotes de 50). Reservas: Sem Retorno no vencimento → Data Limite; etapa final → `MOVED_TIME`; senão `DATE_MODIFY` (aproximado, fica fora do tempo médio) |
| Tempo médio de homologação | média de (data do resultado − início) das Aprovadas e Não aprovadas |
| Tendência (abertas, em dia, próximas, vencidas) | o painel é reconstruído dia a dia (`sitAt`) e compara hoje com 7/30/90 dias atrás; prorrogações usam a Data Limite atual |
| Tendência (aprovação, tempo médio) | resultados registrados nos últimos N dias × N dias anteriores |
| Amostras a devolver | Status do recolhimento = Pendente; dias desde o registro do resultado |
| Calendário | próximo prazo de cada homologação: Data Limite (em andamento) ou Data limite para encerramento (vencidas, enquanto não passar) |
| Parado na etapa | hoje − `MOVED_TIME` (data em que o negócio entrou na etapa atual) |
| Valores em R$ | sempre exatos, com milhar e centavos (R$ 26.218,23); somados em centavos, nunca abreviados |

Os dias e a situação são calculados na hora, no navegador. O painel não depende do campo "Dias restantes", que o fluxo 2987 só atualiza às 7h.

## Arquivos

- `public/app.js`: configuração (códigos dos campos no topo, em `CFG`), carga via REST, regras, gráficos, tabela, permissões e configurações
- `public/demo-data.js`: dados fictícios do modo demonstração
- `public/install.html`: chama `BX24.installFinish()`
- `server.js`: serve `public/` em GET e POST

## Limitações conhecidas

- A data do resultado depende do comentário do fluxo 2671, que existe desde 30/11/2026. Negócios mais antigos usam as datas de reserva.
- O app precisa do escopo **crm** para ler os comentários da timeline (já está entre os escopos).
- Produto é texto livre (`UF_CRM_1782505925157`). O agrupamento só ignora maiúsculas e espaços, e a análise por produto depende da padronização da tarefa 04.
