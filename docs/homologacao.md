# Homologação e testes de segurança

## Objetivo

Preparar um ambiente local e isolado para validar autenticação, permissões e fluxo de partidas antes de qualquer alteração no Firebase de produção.

Esta etapa não publica regras, não cria usuários, não altera dados remotos e não realiza deploy.

## Isolamento do ambiente

O projeto deve ser iniciado explicitamente com o identificador de demonstração:

```powershell
firebase emulators:start --project demo-imagem-acao-historico
```

Não use `firebase deploy`, `firebase use` ou comandos direcionados ao projeto de produção durante a homologação.

A configuração do emulador usa:
- Authentication: http://127.0.0.1:9099
- Realtime Database: http://127.0.0.1:9000
- Emulator UI: http://127.0.0.1:4000

O arquivo `database.rules.json` começa com negação de todas as leituras e gravações. É uma proteção provisória, não a implementação final das regras do jogo. Os testes funcionais de acesso só devem ser executados depois que regras candidatas forem desenvolvidas e validadas exclusivamente no emulador.

## Pré-requisitos

- Node.js e npm instalados.
- Firebase CLI instalado e atualizado.
- Repositório clonado e branch `develop` selecionada.
- Nenhuma chave de conta de serviço, token privado ou credencial administrativa armazenada no repositório.

## Matriz de testes de segurança

| ID | Cenário | Resultado esperado |
|---|---|---|
| AUTH-01 | Usuário não autenticado tenta ler cartas | Acesso negado |
| AUTH-02 | Usuário anônimo tenta abrir painel administrativo | Acesso negado |
| AUTH-03 | Usuário autenticado sem papel administrativo tenta alterar cartas | Acesso negado |
| AUTH-04 | Administrador autorizado acessa painel | Acesso permitido após validação confiável do papel |
| CARD-01 | Cliente tenta listar o banco completo de cartas | Acesso negado |
| CARD-02 | Cliente tenta alterar resposta ou pontuação de uma carta | Acesso negado |
| CARD-03 | Backend confiável seleciona uma carta ativa | Operação permitida conforme validação do servidor |
| ROOM-01 | Participante tenta acessar sala da qual não faz parte | Acesso negado |
| ROOM-02 | Jogador tenta ocupar vaga já reivindicada | Transação rejeitada |
| ROOM-03 | Jogador tenta se declarar anfitrião enviando outro UID | Acesso negado |
| ROOM-04 | Anfitrião autorizado inicia rodada | Operação permitida conforme transição válida |
| ROOM-05 | Participante não designado tenta ler carta privada | Acesso negado |
| ROOM-06 | Participante autorizado recebe apenas o desafio da rodada | Acesso permitido, sem exposição do banco completo |
| ROOM-07 | Cliente tenta gravar diretamente em campos exclusivos do servidor | Acesso negado |
| DATA-01 | Importação contém campos obrigatórios ausentes | Registro rejeitado na pré-validação |
| DATA-02 | Importação contém identificadores duplicados | Duplicidade sinalizada antes da confirmação |
| DATA-03 | Importação contém tipo ou tamanho inválido | Registro rejeitado na validação |
| DATA-04 | Administrador arquiva carta | Carta fica inativa sem exclusão física |

## Critérios de aprovação

- Nenhum usuário anônimo ou autenticado sem autorização consegue acessar funções administrativas.
- O banco completo de cartas e suas respostas não é disponibilizado ao navegador do jogador.
- A carta da rodada só fica acessível aos participantes autorizados.
- UID, papel, pontuação e transições de estado são validados por fonte confiável.
- Operações inválidas são rejeitadas pelas regras ou pelo backend, não apenas ocultadas pela interface.
- Testes negativos são executados além dos testes de fluxo normal.

## Comandos locais

Na pasta do projeto:

```powershell
git switch develop
npm install -g firebase-tools
firebase --version
firebase emulators:start --project demo-imagem-acao-historico
```

Para encerrar os emuladores, use Ctrl+C no terminal.

Não é necessário executar `firebase init` nem selecionar o projeto de produção para usar esta configuração.

## Próximas etapas

1. Implementar e testar regras candidatas no emulador.
2. Definir o backend confiável para seleção de cartas, validação de papéis e transições de partida.
3. Automatizar a matriz de testes, incluindo tentativas de acesso indevido.
4. Só depois integrar o painel administrativo.
5. Submeter qualquer alteração no ambiente real a revisão e autorização explícitas.

## Limites desta entrega

A configuração atual é apenas o ponto de partida da homologação. As regras deny-all não representam as permissões finais do jogo e impedirão operações no Realtime Database até que regras candidatas sejam criadas. Nenhuma alteração foi feita no Firebase remoto.
