# Contrato do backend confiável

**Status:** especificação técnica para implementação e homologação. Nenhuma função foi implantada.

## Por que o backend é necessário

A implementação atual ainda:
- carrega o banco completo em `data/cards.json` no navegador;
- usa autenticação anônima;
- escolhe a carta em JavaScript no cliente;
- grava a carta completa em `rooms/{roomId}/private/currentCard` a partir do cliente;
- permite ao cliente publicar placar e estado da rodada.

As regras do banco podem restringir quem lê e grava caminhos, mas não escondem um arquivo JSON público já baixado pelo navegador. Também não tornam confiável um sorteio executado no cliente.

## Tecnologia proposta

Firebase Cloud Functions (2ª geração) com Firebase Admin SDK e Realtime Database. O Admin SDK opera no servidor e não fica disponível no navegador.

A região deve ser escolhida antes da implantação considerando latência, disponibilidade e custos. Não fixar uma região sem essa decisão.

## Identidade e autorização

### Professor/anfitrião

- O anfitrião deve estar autenticado.
- Durante a migração, a autenticação anônima pode continuar identificando participantes, mas não deve conceder acesso administrativo.
- Operações administrativas exigem custom claim atribuída por processo confiável.
- Nenhuma função aceita `uid`, `role` ou `isAdmin` enviados no corpo como prova de identidade.
- A identidade vem exclusivamente do contexto de autenticação validado pelo Firebase.

### Representante

- O representante autentica-se e reivindica a vaga da sala por operação transacional.
- A função usa o UID do contexto autenticado, não um UID fornecido pelo cliente.
- Uma sala admite apenas um representante ativo, conforme o comportamento atual.
- Deve existir uma estratégia explícita de liberação/substituição do representante e expiração da sala.

## Operações callable/HTTP propostas

Os nomes abaixo são contratos propostos, não endpoints existentes.

### 1. `createRoom`

Entrada:
- `roomCode` ou geração de código no servidor;
- `title`;
- `teams` (nomes e pontuação inicial);
- `settings` (duração, filtros e modo de rodada).

Validações:
- usuário autenticado;
- limite de equipes e tamanho dos nomes;
- duração dentro de faixa permitida;
- código gerado no servidor, com colisão verificada;
- UID do anfitrião derivado do token.

Efeito:
- grava `meta`, `public` e estrutura privada inicial;
- define `hostUid` a partir do token;
- define expiração e timestamps no servidor.

Retorno:
- código da sala e estado público inicial, sem banco de cartas.

### 2. `claimPlayerSeat`

Entrada:
- `roomCode`.

Validações:
- usuário autenticado;
- sala existente e não expirada;
- vaga ainda livre ou já pertencente ao mesmo UID.

Efeito:
- reivindica `playerUid` atomicamente;
- não permite sobrescrever representante ativo.

Retorno:
- confirmação da vaga e dados públicos mínimos.

### 3. `startRound`

Entrada:
- `roomCode`;
- filtros permitidos (tema(s), nível);
- duração solicitada, se a configuração da sala permitir alteração.

Validações:
- anfitrião autenticado e vinculado à sala;
- sala não expirada;
- estado permite iniciar rodada;
- filtros pertencem aos temas ativos;
- há cartas ativas compatíveis.

Efeito:
- seleciona a carta no servidor;
- evita repetição consultando o conjunto de cartas usadas;
- grava a carta selecionada em caminho privado;
- atualiza o estado público sem incluir resposta ou explicação;
- nunca retorna o banco completo.

Retorno ao anfitrião:
- confirmação e metadados mínimos do desafio, sem enviar a resposta se a interface não precisar dela.

Retorno ao representante:
- o desafio da rodada, incluindo a resposta, apenas pela leitura autorizada do caminho privado.

### 4. `finishRound`

Entrada:
- `roomCode`;
- resultado booleano (acerto/erro).

Validações:
- anfitrião vinculado à sala;
- rodada ativa;
- existe desafio atual;
- operação não foi concluída anteriormente.

Efeito:
- encerra rodada;
- calcula pontuação no servidor usando os pontos da carta, nunca valor enviado pelo cliente;
- atualiza equipe/placar;
- publica somente estado público;
- mantém a explicação disponível apenas ao anfitrião.

### 5. `advanceTeam` e `resetRoom`

Validações:
- somente anfitrião da sala;
- transições coerentes com estado atual;
- reset não permite alterar `hostUid`, `playerUid` ou autoria.

Efeito:
- avança equipe ou reinicia placar/controle de cartas usadas;
- limpa o desafio privado quando necessário;
- registra timestamps.

### 6. Operações administrativas de cartas

Operações previstas:
- `listCards`, com paginação e filtros;
- `createCard`;
- `updateCard`;
- `archiveCard`;
- `previewCardImport`;
- `commitCardImport`.

Todas exigem claim administrativa e validação server-side. A prévia de importação não grava dados. A confirmação deve ser explícita e auditável.

## Modelo de dados e exposição

O caminho público da sala deve conter apenas informações necessárias à experiência compartilhada: equipes, pontuação, equipe atual, estado, cronômetro e mensagens.

O caminho privado deve conter somente o desafio corrente e o histórico mínimo de cartas usadas. A resposta e a explicação nunca devem estar no estado público.

O banco mestre `/cards` não deve ser legível por participantes. As funções administrativas acessam esse caminho pelo Admin SDK.

## Regras do Realtime Database

As regras finais devem:
- negar por padrão;
- evitar `.read: true` em nós pais de `rooms`;
- restringir leituras de metadados e estado público a participantes válidos;
- restringir o desafio privado ao anfitrião e ao representante vinculado;
- impedir gravações diretas do cliente em campos cuja autoridade passou para o backend;
- negar leitura e escrita do banco mestre de cartas a clientes comuns;
- validar tamanho, tipo, campos permitidos, expiração e vínculo de UID.

Atenção: as operações realizadas pelo Admin SDK ignoram as regras do Realtime Database. Por isso, cada função precisa validar autorização e payload integralmente.

## Migração sem interromper o jogo

1. Criar projeto/emuladores de homologação e dados fictícios.
2. Implementar funções e regras candidatas sem alterar o HTML atual.
3. Testar com contas/UIDs separados: anfitrião, representante, usuário externo e administrador.
4. Criar uma versão de homologação da interface que usa as funções novas.
5. Executar regressão de criação de sala, entrada, rodada, cronômetro, acerto, erro, troca de equipe e reinício.
6. Confirmar que nenhum navegador consegue baixar `data/cards.json` ou consultar `/cards`.
7. Fazer backup e solicitar autorização explícita antes de qualquer mudança no Firebase real.
8. Publicar em janela controlada, mantendo possibilidade de rollback.

## Critérios para considerar pronto

- Respostas ausentes de todos os arquivos e endpoints públicos.
- Usuário externo não lê dados privados de uma sala.
- Representante não consegue reivindicar vaga ocupada.
- Cliente não consegue escolher a resposta nem alterar pontos arbitrariamente.
- Usuário anônimo não acessa operações administrativas.
- Funções rejeitam chamadas sem autenticação, com sala expirada ou estado inválido.
- Testes automatizados positivos e negativos aprovados.
- Interface atual mantém suas funcionalidades após a migração.

## Não incluído nesta etapa

Este contrato não cria projeto Cloud Functions, não instala dependências, não cria contas, não atribui claims, não modifica regras de produção e não executa deploy. Esses passos dependem da homologação e das decisões de configuração do projeto.
