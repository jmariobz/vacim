# Configuração

Toda a configuração fica num único arquivo, `config.json`, servido junto com o sistema. Ele pode ser gerado pelo `configurador.html` ou escrito à mão a partir do [`config.exemplo.json`](../config.exemplo.json).

## Campos

| Campo | Para quê |
|---|---|
| `firebase.*` | Conexão com o projeto (obrigatório: `apiKey`, `authDomain`, `projectId`) |
| `orgao.nome`, `municipio`, `uf` | Login, termo de confidencialidade e aviso de privacidade |
| `encarregado.nome`, `email` | Contato do encarregado no aviso de privacidade |
| `marca.nomeSistema` | Nome no login, no menu e na aba do navegador (padrão: VacIM) |
| `marca.publico` | Texto do público acompanhado (ex.: "Menores de 1 ano") |
| `marca.descricao` | Frase da tela de login |
| `marca.rotuloCoordenacao` | Nome do perfil que vê todas as UBS |
| `marca.corPrimaria` | Cor principal, em hexadecimal. O sistema ajusta o texto para manter a leitura |
| `marca.logo` | Caminho da logo dentro de `public/` (ex.: `marca/logo.png`) |
| `localDados` | Região do Firestore, mostrada no aviso de privacidade |
| `retencao` | Texto da política de retenção |
| `ubs` | Lista de UBS sugerida nos cadastros |

## Duas formas de entregar a configuração

**Variável de ambiente (recomendado).** No Cloudflare Pages, crie a variável `APP_CONFIG` com o JSON em uma linha (o botão "Copiar para a variável APP_CONFIG" do configurador faz isso) e use o comando de build `node scripts/gerar-config.mjs`. O script grava `public/config.json` no momento do deploy, e a configuração nunca entra no repositório.

**Arquivo.** Para publicar arrastando a pasta, coloque o `config.json` dentro de `public/`. Ele já está no `.gitignore`.

O script também aceita variáveis separadas, para quem prefere: `FIREBASE_API_KEY`, `FIREBASE_AUTH_DOMAIN`, `FIREBASE_PROJECT_ID`, `FIREBASE_STORAGE_BUCKET`, `FIREBASE_MESSAGING_SENDER_ID`, `FIREBASE_APP_ID`, `ORGAO_NOME`, `ORGAO_MUNICIPIO`, `ORGAO_UF`, `ENCARREGADO_NOME`, `ENCARREGADO_EMAIL`, `MARCA_NOME`, `MARCA_PUBLICO`, `MARCA_COR`, `MARCA_LOGO`, `MARCA_COORDENACAO`, `UBS_LISTA` (separada por `;`), `POLITICA_RETENCAO` e `LOCAL_DADOS`.

## Sobre a chave do Firebase

A `apiKey` do Firebase identifica o projeto e chega ao navegador de qualquer forma. Ela não é uma senha: quem protege os dados são as regras do `firestore.rules` e o login. Mesmo assim, restrinja a chave ao endereço do sistema no Google Cloud Console (APIs e serviços > Credenciais > Referenciadores HTTP).

## Cor e logotipo

- A cor principal gera sozinha os tons de botões, destaques e foco, no tema claro e no escuro. Se a cor for clara, o texto sobre ela passa a ser escuro.
- O logotipo precisa ser um arquivo dentro de `public/` (por exemplo `marca/logo.png`). Endereços de outros sites são ignorados, porque a política de segurança da página só carrega imagens do próprio site.
- Sem logotipo, aparece um ícone neutro com a cor da marca.

## Calendário vacinal

O esquema de 0 a 12 meses segue o Programa Nacional de Imunizações e fica na constante `SCHED` do `index.html`, com os intervalos mínimos entre doses em `SERIE_ANT`. Mudanças no calendário nacional entram numa nova versão do VacIM.
