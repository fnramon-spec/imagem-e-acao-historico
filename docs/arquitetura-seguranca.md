# Arquitetura de dados e segurança — proposta de implementação

**Status:** especificação para homologação. Não aplicada ao Firebase em produção.

## 1. Objetivos

1. Permitir que professores autorizados criem e mantenham cartas.
2. Permitir importação de CSV/XLSX com pré-visualização e validação antes de gravar.
3. Manter respostas fora de qualquer arquivo público baixado pelo navegador.
4. Entregar ao representante somente o desafio sorteado para a rodada.
5. Preservar a experiência atual de equipes, cronômetro, pontuação e sincronização.

## 2. Diagnóstico da implementação atual

O jogo atual:
- Carrega `data/cards.json` no navegador. Esse arquivo é público e expõe respostas.
- Usa autenticação anônima do Firebase.
- Armazena salas em `rooms/{roomId}`, com `meta`, `public` e `private`.
- Guarda a carta completa em `rooms/{roomId}/private/currentCard`.
- Permite que o representante reivindique `meta/playerUid` por transação.

A separação visual entre telas não protege dados que o cliente já consegue baixar. A autenticação anônima identifica uma sessão, mas não prova que ela pertence a um professor. Portanto, não é suficiente para autorizar operações administrativas.

## 3. Modelo de dados proposto

A proposta abaixo é um destino de migração, não uma descrição de regras já publicadas.

```text
/cards/{cardId}
  answer
  category
  level
  points
  themeIds
  explanation
  drawing
  active
  createdAt
  updatedAt
  createdBy
  updatedBy

/themes/{themeId}
  name
  active
  createdAt
  updatedAt

/admins/{uid}
  role: "admin" | "editor"
  active
  createdAt

/rooms/{roomId}/meta
  hostUid
  playerUid
  createdAt
  expiresAt

/rooms/{roomId}/public
  title
  teams
  currentTeam
  remaining
  status
  message
  roundActive
  updatedAt

/rooms/{roomId}/private/currentCard
  cardId
  answer
  category
  level
  points
  themeIds
  explanation
  drawing

/rooms/{roomId}/private/used
  cardIds
```

### Observações sobre o esquema

- `themeIds` permite que uma carta pertença a mais de uma área histórica. A interface poderá manter a seleção de uma ou várias áreas.
- Os nomes originais dos oito temas devem ser mantidos durante a migração. A criação de novos temas será feita por registro em `themes`, sem alterar silenciosamente os nomes antigos.
- `active: false` arquiva uma carta sem apagá-la. Isso preserva referências de partidas anteriores.
- Os campos de autoria e data facilitam auditoria.
- O cliente não deve baixar `/cards` inteiro se isso expuser respostas. A leitura e o sorteio devem ocorrer em ambiente confiável.

## 4. Fluxo seguro de autorização

### Professor / administrador

1. O professor autentica-se por um provedor de autenticação apropriado (por exemplo, e-mail/senha ou provedor institucional).
2. Uma função de backend confiável verifica a identidade e atribui uma custom claim, como `admin: true` ou uma função `role`.
3. As regras do Realtime Database autorizam operações administrativas somente para usuários autenticados com a claim apropriada.
4. A função de backend realiza operações sensíveis e valida os dados recebidos.

Não confiar em:
- botão escondido no HTML;
- variável JavaScript dizendo que o usuário é administrador;
- UID informado pelo próprio navegador;
- cadastro de e-mail em uma lista que o próprio cliente possa editar;
- autenticação anônima como prova de função administrativa.

### Partida e representante

1. O professor autenticado cria uma sala.
2. A sala publica apenas informações necessárias à TV e aos participantes: equipes, placar, cronômetro e estado.
3. O representante entra com o código e reivindica a vaga de forma atômica.
4. Quando o professor inicia a rodada, uma função confiável escolhe uma carta ativa, respeita os filtros e evita repetição.
5. A função grava somente a carta sorteada em `private/currentCard`.
6. As regras permitem a leitura desse desafio ao professor da sala e ao UID do representante reivindicado. Outros usuários não podem ler o caminho privado.
7. Ao encerrar ou trocar a equipe, o desafio é removido ou invalidado.

**Importante:** se o cliente do professor continuar baixando todo o banco de cartas, as respostas continuarão acessíveis a qualquer pessoa capaz de inspecionar a sessão do professor. Para sigilo consistente, o sorteio deve ser executado no backend e o painel deve usar operações administrativas autenticadas.

## 5. Regras de segurança — requisitos, não código pronto

As regras finais precisam ser implementadas e testadas no Firebase Emulator Suite antes de qualquer publicação. Devem cobrir, no mínimo:

| Recurso | Leitura | Escrita |
|---|---|---|
| `cards` | Backend/administrador autorizado; nunca público | Administrador/editor autorizado via backend |
| `themes` | Backend/administrador conforme necessidade | Administrador/editor autorizado |
| `admins` | Nunca listagem pública | Somente processo administrativo confiável |
| `rooms/{id}/public` | Participantes autorizados da sala | Host autorizado, com validação de campos |
| `rooms/{id}/meta` | Mínimo necessário para entrada e controle | Host ou fluxo confiável de reivindicação |
| `rooms/{id}/private/currentCard` | Host e representante vinculado à sala | Somente host/backend |
| `rooms/{id}/private/used` | Host/backend | Somente host/backend |

As regras do Realtime Database são hierárquicas: uma permissão ampla em um nó pai não pode ser anulada por uma regra mais restritiva em um filho. Por isso, não se deve conceder leitura geral em `rooms/{id}` e tentar esconder `private` apenas com regras nos descendentes.

As regras também devem validar tipos, limites de tamanho, campos permitidos, transições de estado, vínculo do UID com a sala e expiração. A matriz acima é um requisito funcional; não substitui regras completas e testes de abuso.

## 6. Importação de CSV/XLSX

Fluxo proposto:
1. Selecionar arquivo.
2. Ler e mostrar uma prévia sem gravar.
3. Mapear colunas para os campos do banco.
4. Validar resposta, categoria, dificuldade, pontos e tema(s).
5. Detectar duplicatas por ID e por combinação normalizada de resposta + categoria + tema(s).
6. Exibir erros por linha e permitir corrigir ou cancelar.
7. Mostrar resumo: novas cartas, atualizações, duplicatas ignoradas e linhas inválidas.
8. Exigir confirmação explícita antes de gravar.
9. Registrar autor e data da operação.

A importação deve limitar tamanho e quantidade de linhas, rejeitar fórmulas/conteúdo inesperado quando aplicável e nunca executar macros ou conteúdo ativo de planilhas.

## 7. Plano de implementação em etapas

### Etapa A — homologação de segurança
- Criar projeto/ambiente Firebase separado para testes, ou usar emuladores locais.
- Especificar regras completas e casos de teste positivos e negativos.
- Verificar que um usuário anônimo não lê cartas, temas administrativos ou respostas privadas de outras salas.
- Verificar que outro representante não lê o desafio da sala.
- Verificar que um usuário comum não consegue atribuir a si mesmo privilégios administrativos.

### Etapa B — backend confiável
- Implementar operações de administração e sorteio no backend.
- Configurar claims administrativas por processo confiável.
- Implementar validação de payloads e auditoria.
- Testar expiração e limpeza de salas.

### Etapa C — painel administrativo
- Listar, criar, editar e arquivar cartas.
- Gerenciar temas.
- Importar CSV/XLSX com prévia e confirmação.
- Exibir histórico básico de alterações.

### Etapa D — integração do jogo
- Remover a leitura pública de `data/cards.json`.
- Substituir sorteio local por chamada autenticada ao backend.
- Manter compatibilidade da interface atual.
- Testar telas do professor, TV e representante em dispositivos diferentes.

### Etapa E — revisão e publicação
- Revisar regras e logs.
- Executar testes de regressão.
- Fazer backup.
- Solicitar autorização antes de mesclar em `main` e antes de publicar no Firebase Hosting.

## 8. Decisões que precisam ser confirmadas antes do desenvolvimento do painel

1. **Quem poderá administrar?** Recomendação: somente contas previamente autorizadas pelo administrador principal, sem cadastro público.
2. **Como os professores entrarão?** Recomendação inicial: e-mail/senha com verificação de e-mail; autenticação institucional poderá ser avaliada depois.
3. **Cartas em várias áreas:** recomendação: permitir múltiplos temas por carta, preservando os oito temas existentes.
4. **Importação:** recomendação: CSV e XLSX, sempre com pré-visualização e confirmação.
5. **Exclusão:** recomendação: arquivar/desativar em vez de apagar definitivamente.

## 9. Limites desta entrega

Este documento não altera o Firebase, não cria usuários, não configura custom claims, não publica regras e não implanta funções de backend. Nenhuma regra de produção deve ser substituída por um exemplo incompleto. A migração do jogo para este modelo só começa depois da homologação da segurança.
