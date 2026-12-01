# Próxima etapa de homologação — backend inicial

Os cenários abaixo ainda precisam ser executados no Emulator Suite antes de integrar o HTML:

1. Compilar TypeScript com `npm run build`.
2. Criar sala sem autenticação: deve falhar com `unauthenticated`.
3. Criar sala autenticado com duas equipes: deve retornar código de seis caracteres.
4. Tentar criar sala com uma equipe: deve falhar com `invalid-argument`.
5. Tentar criar sala com nove equipes: deve falhar com `invalid-argument`.
6. Tentar criar sala com tempo abaixo de 30 ou acima de 300 segundos: deve falhar.
7. Criar sala e confirmar que os nós `meta`, `public` e `private` existem com os valores iniciais esperados.
8. Entrar como representante autenticado: deve reservar a vaga.
9. Tentar reservar a mesma vaga com outro UID: deve falhar com `already-exists`.
10. Tentar entrar com código inexistente: deve falhar com `not-found`.
11. Tentar usar código malformado: deve falhar com `invalid-argument`.
12. Chamar `checkAdminAccess` sem claim administrativa: deve retornar `authorized: false`.
13. Chamar `checkAdminAccess` com claim `admin: true` e e-mail não verificado: deve retornar `authorized: false`.
14. Chamar `checkAdminAccess` com claim `admin: true` e e-mail verificado: deve retornar `authorized: true`.
15. Tentar entrar em uma sala cujo nó `meta` não existe: deve falhar com `not-found`.
16. Tentar entrar em sala com `meta.hostUid` ausente ou inválido: deve falhar com `failed-precondition`.
17. Tentar entrar como o próprio UID do professor: deve falhar com `failed-precondition`.
18. Disputar simultaneamente a vaga com dois UIDs diferentes: exatamente um deve reservar a vaga; o outro deve receber `already-exists`.
19. Repetir a entrada com o mesmo UID já reservado: deve ser idempotente e retornar sucesso.

**Estado:** testes de integração automatizados adicionados em `test/integration.test.mjs` e conectados ao workflow de CI via Firebase Emulator Suite. A cobertura automatizada atual inclui autenticação obrigatória, autorização administrativa, criação de sala, validação de payload, sala inexistente, bloqueio do professor, disputa concorrente pela vaga, idempotência e verificação de acesso administrativo. Os cenários de inspeção direta da estrutura gravada, código malformado, quantidade máxima de equipes, e-mail não verificado, `meta` ausente/inválido e leitura via regras ainda precisam de cobertura específica. A execução real do novo workflow ainda está pendente; não considerar o backend homologado até o CI concluir com sucesso e os cenários restantes serem verificados.
