# Cloud Functions — etapa inicial

Esta pasta contém a primeira camada de backend confiável do Imagem & Ação Histórico.

## Ambiente

- Node.js 20
- Firebase Functions v2 (callable HTTPS)
- Firebase Admin SDK
- TypeScript em modo estrito

## Operações implementadas

### `createRoom`
Exige conta previamente autorizada com custom claim `admin: true` e e-mail verificado. Valida título, tempo (30–300 segundos) e de 2 a 8 equipes. Gera código de seis caracteres e cria atomicamente a estrutura inicial:

- `rooms/{codigo}/meta`
- `rooms/{codigo}/public`
- `rooms/{codigo}/private`

A operação não recebe nem retorna cartas.

### `claimPlayerSeat`
Exige usuário autenticado (inclusive representante anônimo, conforme configuração futura), valida o código e reserva atomicamente a única vaga de representante. O professor que criou a sala não pode ocupar essa vaga.

### `checkAdminAccess`
Verifica a custom claim `admin: true` e o e-mail verificado. Não cria usuários, não atribui claims e não eleva privilégios.

## Teste local

No diretório `functions`:

```powershell
npm install
npm test
```

Na raiz do projeto, com Firebase CLI instalado:

```powershell
firebase emulators:start --only auth,database,functions
```

O projeto de demonstração deve ser selecionado explicitamente com o identificador `demo-imagem-acao-historico` (por exemplo, via `--project demo-imagem-acao-historico`). Não configure alias para o projeto de produção nesta fase.

## Testes automatizados

O comando `npm test` compila o TypeScript e executa testes unitários de validação de equipes, duração e código de sala. O comando `npm run test:integration` executa testes de integração contra Auth e Functions Emulator; rode-o dentro do Emulator Suite. O workflow do GitHub executa ambos em um projeto `demo-` isolado. A cobertura de integração atual não substitui a revisão de regras e a homologação completa descrita em `TEST_PLAN.md`.

## Limitações intencionais desta etapa

- O HTML ainda não foi integrado às funções callable.
- As regras do Realtime Database permanecem em negação total; portanto, a sala criada por estas funções ainda não pode ser consumida pelo cliente até a próxima etapa de regras e integração.
- Não existe ainda função para iniciar rodada, sortear carta, pontuar ou administrar cartas. Isso depende da migração do banco de cartas para armazenamento privado e de validações autoritativas no servidor.
- Não há provisionamento de administrador nesta etapa.
- Nenhuma função foi implantada no Firebase de produção.

## Segurança

Nunca coloque credenciais de service account, chaves privadas ou tokens no repositório. A custom claim administrativa deve ser atribuída somente por processo confiável, fora do cliente.
