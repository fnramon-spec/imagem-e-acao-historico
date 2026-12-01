# Política de acesso administrativo

**Decisão adotada:** o painel não terá cadastro público. Somente contas previamente autorizadas pelo administrador principal poderão administrar o banco de cartas e os temas.

## Princípios

1. Não existe botão de cadastro de administrador.
2. Login, por si só, não concede privilégios.
3. A autorização é representada por Firebase Authentication custom claims, atribuídas exclusivamente por processo confiável no servidor/ambiente administrativo.
4. O navegador nunca pode atribuir ou alterar seu próprio papel.
5. A conta administrativa deve usar autenticação não anônima e e-mail verificado.
6. O backend valida a claim em toda operação administrativa. A interface apenas oculta/mostra recursos; ela não é a barreira de segurança.
7. A lista de administradores não será pública nem editável pelo cliente.

## Papéis iniciais

- `admin`: pode gerenciar cartas, temas, importações e autorizações de acesso.
- Sem claim administrativa: pode participar de partidas conforme as permissões de sala, mas não administrar conteúdo.

Não haverá papel `editor` na primeira versão. Ele poderá ser adicionado depois, com permissões menores e bem definidas.

## Como autorizar a primeira conta

A primeira conta será provisionada manualmente pelo responsável técnico, fora do navegador, depois de confirmar a identidade do professor responsável.

Procedimento previsto:
1. Criar/confirmar a conta no Firebase Authentication usando e-mail/senha.
2. Exigir verificação do e-mail e ativar MFA quando disponível e operacionalmente viável.
3. Obter o UID da conta no Firebase Authentication.
4. Executar ferramenta administrativa local com credenciais de operador confiável para atribuir a custom claim `role: "admin"`.
5. Revogar/renovar tokens de sessão para que a claim atualizada seja refletida no cliente.
6. Testar a conta no emulador e confirmar que contas comuns/anônimas recebem acesso negado.
7. Registrar a concessão e a justificativa em controle administrativo seguro, sem publicar dados pessoais ou credenciais no Git.

O provisionamento inicial não deve ser exposto como função HTTP pública nem como endpoint callable disponível ao próprio usuário.

## Remoção de acesso

A remoção deve ser feita por operador confiável:
- remover a claim administrativa;
- revogar refresh tokens;
- verificar que chamadas administrativas passam a falhar;
- registrar data, responsável e motivo.

## Segredos e credenciais

- Nunca commitar chave JSON de service account, tokens, senhas ou códigos de recuperação.
- Usar Application Default Credentials ou Secret Manager no ambiente confiável.
- Não colocar credenciais administrativas no HTML, JavaScript do navegador ou variáveis VITE/REACT_APP públicas.
- O Firebase Web API key é identificador público do app, não substitui autorização.

## Decisões ainda pendentes para implantação

- Endereço de e-mail da primeira conta: será informado pelo responsável, não presumido.
- Projeto Firebase de destino: homologação primeiro; qualquer ação no projeto real requer autorização explícita.
- Política de recuperação da conta e MFA: confirmar antes da ativação em produção.

## Estado

Esta política documenta a decisão de produto e o processo seguro. Nenhuma conta foi criada ou autorizada e nenhuma custom claim foi atribuída.
