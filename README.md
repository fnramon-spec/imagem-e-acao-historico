# Imagem & Ação Histórico

Jogo educativo de História para atividades colaborativas em sala de aula, pensado para uso no Ensino Médio.

## Versão atual

A versão-base do jogo está em `index.html`. Ela mantém a identidade visual de inspiração histórica e inclui:

- Configuração de partidas e equipes;
- Tela do professor/TV e área secreta do representante no celular;
- Sincronização entre dispositivos usando Firebase Realtime Database;
- Autenticação anônima do Firebase;
- Temporizador, pontuação e sorteio de desafios;
- Banco inicial de 120 cartas, com níveis Fácil e Médio;
- Filtros por conteúdo histórico.

## Tecnologias

- HTML, CSS e JavaScript (módulo ES);
- Firebase Authentication;
- Firebase Realtime Database;
- Firebase Hosting (para publicação).

## Executar localmente

Como o arquivo usa módulos JavaScript e os SDKs do Firebase, abra o projeto por um servidor HTTP local — não pelo protocolo `file://`.

Com o Firebase CLI instalado e o projeto Firebase selecionado:

```powershell
firebase emulators:start
```

Ou, para publicar no Firebase Hosting depois de conferir as configurações locais:

```powershell
firebase deploy --only hosting
```

**Atenção:** publicar no GitHub não publica nem altera automaticamente o site do Firebase. Faça o deploy somente quando quiser atualizar o site.

## Configuração Firebase

O jogo depende de um projeto Firebase com:

1. Authentication com o provedor **Anonymous** habilitado;
2. Realtime Database criado e configurado;
3. Regras de segurança adequadas para separar os dados públicos da sala dos dados privados do desafio.

A configuração web do Firebase presente no HTML identifica o projeto cliente; ela não substitui regras de segurança. Não publique chaves privadas, arquivos de conta de serviço, tokens ou credenciais administrativas. As regras do banco devem ser revisadas antes de qualquer ampliação do acesso.

## Organização planejada

A próxima evolução prevista é separar o banco de cartas do HTML e construir uma área administrativa para cadastrar, editar, ativar/desativar e importar cartas, preservando as 120 cartas existentes. Essa funcionalidade ainda não faz parte desta versão-base.

## Estado da migração

Este repositório mantém o código-fonte versionado. O Firebase Hosting continua sendo o ambiente de publicação do jogo; alterações no GitHub não são implantadas automaticamente.
