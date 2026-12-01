# Registro de decisões técnicas

## DEC-001 — Administração sem cadastro público

- **Status:** adotada
- **Decisão:** somente contas previamente autorizadas podem administrar.
- **Implementação:** Firebase Authentication + custom claims atribuídas por processo confiável.
- **Papel inicial:** `admin`.
- **Não permitido:** cadastro público, papel vindo do navegador, lista de e-mails editável no cliente ou autenticação anônima como autorização administrativa.
- **Motivo:** impedir que qualquer visitante crie uma conta e obtenha acesso ao banco de cartas.

## DEC-002 — Migração segura do banco de cartas

- **Status:** adotada como requisito
- **Decisão:** respostas e explicações saem de arquivos públicos e passam a ser lidas pelo backend confiável.
- **Motivo:** JSON público pode ser baixado por qualquer visitante; ocultar elementos na interface não protege o conteúdo.

## DEC-003 — Homologação antes da produção

- **Status:** adotada
- **Decisão:** regras, funções e fluxo administrativo serão testados em emuladores/ambiente separado antes de qualquer publicação.
- **Motivo:** preservar a versão funcional e evitar alteração acidental no Firebase real.

## DEC-004 — Exclusão lógica de cartas

- **Status:** adotada como requisito
- **Decisão:** arquivar/desativar cartas, sem apagar definitivamente como comportamento padrão.
- **Motivo:** preservar referências históricas e auditoria.

## DEC-005 — Várias áreas por carta

- **Status:** proposta mantida
- **Decisão:** permitir associação de uma carta a vários temas, preservando os oito temas atuais.
- **Motivo:** flexibilidade pedagógica sem perder a classificação existente.
