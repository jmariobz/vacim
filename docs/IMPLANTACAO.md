# Implantação

Passo a passo para uma secretaria colocar o VacIM no ar, do projeto Firebase à equipe cadastrada.

## Como funciona a distribuição

Cada secretaria tem a **própria instalação** e o **próprio projeto Firebase**. Os dados de um município nunca ficam no mesmo banco que os de outro, e cada secretaria é a controladora dos próprios dados perante a LGPD.

Custo: o plano gratuito do Firebase (Spark) e do Cloudflare Pages costuma bastar para um município pequeno ou médio.

## Implantação em 6 passos

### 1. Criar o projeto Firebase

1. Acesse console.firebase.google.com e crie um projeto (o Google Analytics pode ficar desligado).
2. **Firestore Database** > Criar banco de dados > modo de produção > local **southamerica-east1 (São Paulo)**. A região não pode ser mudada depois. Fora do Brasil, há transferência internacional de dados (LGPD art. 33).
3. **Authentication** > Começar > ative **E-mail/senha**.
4. **Firestore Database** > **Regras**: apague o conteúdo, cole o de `firestore.rules` e clique em **Publicar**.
5. Configurações do projeto > Seus apps > ícone **Web** (`</>`) > registre o app e copie o bloco `firebaseConfig`.

### 2. Gerar a configuração

Abra o `configurador.html` (na raiz do repositório) no navegador (dois cliques no arquivo). Preencha:

- o `firebaseConfig` copiado no passo anterior;
- o órgão, o município e o encarregado de dados;
- o nome do sistema, a cor e a logo;
- a lista de UBS.

No fim, baixe o `config.json` ou copie o conteúdo para a variável `APP_CONFIG`. Se usou logo, baixe também o `logo.png` e coloque em `public/marca/`.

### 3. Publicar no Cloudflare Pages

**Com Git (recomendado):**

1. Faça um **fork** deste repositório na conta da secretaria, ou baixe o código e suba para um repositório próprio. O `config.json` já está no `.gitignore` e nunca deve ir para o repositório.
2. Cloudflare > Workers e Pages > Criar > Pages > conectar o repositório.
3. Comando de build: `node scripts/gerar-config.mjs`. Diretório de saída: `public`.
4. Configurações > Variáveis de ambiente: crie `APP_CONFIG` e cole o conteúdo copiado no configurador. Marque como **criptografada**.

**Sem Git (arrastar a pasta):**

1. Coloque o `config.json` baixado dentro de `public/`.
2. Cloudflare > Pages > Enviar ativos > arraste a pasta `public`.
3. Nunca publique o `config.json` em repositório.

Outros serviços de hospedagem estática também funcionam (Firebase Hosting, Netlify). Nesse caso, configure os cabeçalhos do arquivo `_headers` no painel do serviço.

### 4. Proteger a chave do Firebase

A chave web do Firebase não é senha: quem protege os dados são as regras do passo 1. Mesmo assim, restrinja a chave:

Google Cloud Console > APIs e serviços > Credenciais > a chave "Browser key" > **Restrições do aplicativo** > Referenciadores HTTP > adicione só o endereço do sistema (ex.: `https://vacinacao-seumunicipio.pages.dev/*`).

### 5. Criar a primeira coordenação

A primeira pessoa precisa ser criada pelo Firebase Console. Depois disso, a equipe é cadastrada pelo próprio sistema.

1. **Authentication** > Adicionar usuário > e-mail e uma senha provisória. Copie o **UID**.
2. **Firestore** > Iniciar coleção `usuarios` > ID do documento = o UID > campos:

| Campo | Tipo | Valor |
|---|---|---|
| `nome` | string | nome da pessoa |
| `email` | string | e-mail da pessoa |
| `perfil` | string | `coord` |
| `ativo` | boolean | `true` |

3. Entre no sistema com esse e-mail e use **Esqueci minha senha** para criar a senha definitiva.

### 6. Cadastrar a equipe

Já dentro do sistema, a coordenação toca no ícone de **Equipe** (no alto da tela) > **Nova pessoa**. Informa nome, e-mail, perfil e UBS. A pessoa recebe um e-mail para criar a própria senha.

Na mesma tela dá para mudar alguém de UBS ou desativar o acesso. Desative no mesmo dia quem sair da equipe.

Se aparecer o aviso de que o Firebase está bloqueando a criação de contas, vá em Authentication > Configurações > Ações do usuário e ative a criação de contas (*sign-up*). Com isso, alguém de fora até consegue criar uma conta, mas ela não acessa nada sem ser ativada pela coordenação.

## Importar crianças de outro sistema

Monte um arquivo JSON no formato de [`exemplos/importacao.exemplo.json`](../exemplos/importacao.exemplo.json):

- `id`: código único (letras, números, `_` ou `-`);
- `nasc` e as datas das doses no formato `AAAA-MM-DD`;
- `ubs`: escrita igual à lista de UBS.

No sistema, como coordenação: ícone de conexão (alto da tela) > **Importar crianças**. Depois, apague o arquivo do computador.

Códigos das doses aceitos: `bcg`, `hepb`, `penta1`, `penta2`, `penta3`, `vip1`, `vip2`, `vip3`, `pneumo1`, `pneumo2`, `pneumoR`, `rota1`, `rota2`, `meningo1`, `meningo2`, `meningoACWY`, `influenza`, `fa`, `tv1`.

## Atualizar para uma nova versão

Substitua `public/index.html`, `public/vendor/` e `firestore.rules` (publique as regras de novo no console). O `config.json`, a logo e os dados não mudam. Veja o que mudou em [CHANGELOG.md](../CHANGELOG.md).
