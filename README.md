# Imagem & Ação Histórico

Jogo educativo de História para atividades colaborativas em sala de aula, pensado para uso no Ensino Médio.

## Versão em desenvolvimento

A branch `develop` contém a migração do banco de cartas para um arquivo JSON externo. A branch `main` e a cópia de segurança permanecem preservadas.

## Funcionalidades existentes

- Configuração de partidas e equipes;
- Tela do professor/TV e área do representante no celular;
- Sincronização entre dispositivos usando Firebase Realtime Database;
- Autenticação anônima do Firebase;
- Temporizador, pontuação e sorteio de desafios;
- Filtros por conteúdo histórico e dificuldade;
- Banco inicial de 120 cartas.

## Estrutura do projeto

```text
/
├── index.html
├── data/
│   └── cards.json
└── README.md
```

## Banco de cartas

O jogo agora carrega as cartas de `data/cards.json` por meio de `fetch()`, em vez de manter os 120 registros duplicados dentro do HTML. A página valida a resposta HTTP, a estrutura de lista e a presença dos oito campos originais antes de habilitar a partida.

Campos preservados: `id`, `answer`, `category`, `level`, `points`, `theme`, `explanation` e `drawing`.

Os oito temas originais permanecem sem renomeação:
- História Antiga
- História Contemporânea
- História Geral
- História Medieval
- História Moderna
- História da África
- História de Mato Grosso
- História do Brasil

Se o JSON não carregar ou estiver inválido, a interface informa o problema e impede a criação da sala. Isso evita iniciar uma partida com banco vazio ou incompleto.

**Nota de segurança:** o banco JSON é um arquivo público necessário ao carregamento do jogo. Portanto, qualquer pessoa que consiga acessar o site também poderá consultar as respostas do banco. A separação entre tela pública e tela do representante é uma proteção de interface/sincronização, não uma barreira de confidencialidade contra quem inspeciona os arquivos públicos. Para uso competitivo com sigilo real, será necessário migrar a seleção e entrega das cartas para uma arquitetura autenticada no servidor, acompanhada de regras Firebase adequadas.

## Executar e testar localmente

Não abra o HTML diretamente por `file://`; a leitura do JSON exige servidor HTTP.

Com Node.js instalado, uma opção simples é iniciar um servidor estático na pasta do projeto:

```powershell
npx http-server . -p 8080
```

Depois, abra `http://localhost:8080`.

Para testar com o Firebase Emulator Suite, configure os emuladores e execute:

```powershell
firebase emulators:start
```

## Firebase e publicação

O jogo depende de:
1. Firebase Authentication com o provedor **Anonymous** habilitado;
2. Realtime Database;
3. Regras de segurança que separem os dados públicos da sala dos dados privados do desafio.

A configuração web do Firebase identifica o projeto cliente; ela não substitui regras de segurança. Não publique chaves privadas, arquivos de conta de serviço, tokens ou credenciais administrativas.

Publicar no GitHub não atualiza automaticamente o Firebase Hosting. O deploy deve ser feito separadamente e somente após os testes e autorização.

## Próximas etapas planejadas

1. Validar a migração do JSON em ambiente local e no ambiente de homologação;
2. Definir arquitetura de administração e autenticação de professores;
3. Construir painel para cadastrar, editar, ativar/desativar e importar cartas;
4. Revisar regras e fluxo de dados para proteger respostas antes de uma rodada;
5. Só então avaliar a integração e publicação na versão principal.
## Arquitetura e segurança

A proposta de arquitetura do painel administrativo, do modelo de dados e das regras de acesso está documentada em [docs/arquitetura-seguranca.md](docs/arquitetura-seguranca.md). É uma especificação para homologação; ainda não foi aplicada ao Firebase.
