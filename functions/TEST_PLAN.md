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

**Estado:** casos especificados, ainda não executados. Não considerar o backend homologado até registrar os resultados reais.
