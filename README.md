# VacIM

**Vacinação Infantil Municipal**

Sistema web para acompanhar o calendário vacinal das crianças menores de 1 ano, por UBS e por agente comunitário de saúde. A equipe registra as doses aplicadas, o sistema calcula as próximas datas e mostra quem está com vacina atrasada, quem precisa vacinar nos próximos dias e como está a cobertura de cada UBS. Funciona no navegador, sem instalar nada, e roda de graça no Firebase e no Cloudflare Pages.

É **white label**: nome, logotipo, cor, órgão e lista de UBS ficam num arquivo de configuração, gerado por um formulário que acompanha o projeto. O mesmo código serve para qualquer secretaria de saúde.

![Lista de crianças com vacina atrasada](docs/img/criancas.png)

## O que o sistema faz

- **Caderneta digital**: as doses de cada criança organizadas por idade (ao nascer, 2, 3, 4, 5, 6, 9 e 12 meses), com o que fazer agora em destaque.
- **Aprazamento automático**: a data de cada dose considera a idade da criança e o intervalo mínimo desde a dose anterior da mesma vacina.
- **Alertas**: cores iguais em todas as telas para em dia, vai vencer, atrasada e ainda não. Datas impossíveis (antes do nascimento ou da dose anterior) ficam sinalizadas para correção.
- **Registro rápido**: "Registrar vacinas aplicadas" já marca as atrasadas e as que vencem hoje; basta escolher a data.
- **Agenda**: calendário e lista com as atrasadas e as previstas para os próximos 30 dias, para organizar a busca ativa.
- **Painel**: cobertura por UBS ou por ACS, situação das doses, atrasos por agente e tabela de pendências, com exportação para Excel.
- **Equipe**: a coordenação cadastra as pessoas, define a UBS de cada uma e desativa acessos, sem precisar do console do Firebase.
- **Guia de primeiro acesso** e botões grandes, pensados para quem usa o sistema no celular.

| Caderneta | Agenda | Celular |
|---|---|---|
| ![Caderneta da criança](docs/img/caderneta.png) | ![Agenda de vacinação](docs/img/agenda.png) | ![Lista no celular](docs/img/celular-lista.png) |

| Painel | Equipe |
|---|---|
| ![Painel de cobertura](docs/img/painel.png) | ![Gestão da equipe](docs/img/equipe.png) |

## Segurança e LGPD

| Medida | Como funciona |
|---|---|
| Sem credenciais no código | As chaves do Firebase vêm do `config.json`, gerado no deploy a partir de uma variável de ambiente. Não há senhas no código. |
| Acesso individual | Cada pessoa entra com o próprio e-mail e senha (Firebase Authentication). A sessão termina ao fechar a aba ou após 15 minutos sem uso. |
| Separação por UBS no servidor | As regras do Firestore (`firestore.rules`) só entregam a cada UBS as próprias crianças. Esconder dados na tela não é controle de acesso. |
| Nada no aparelho | Não usa `localStorage`, cookie nem cópia offline do banco. Os dados ficam só na memória da aba. |
| Minimização | CPF mascarado na tela e na planilha exportada. Ver o número completo exige um toque e fica registrado. |
| Registro de operações (art. 37) | Coleção `auditoria` com quem cadastrou, alterou, excluiu, exportou ou viu um CPF, sem guardar nome nem CPF da criança. |
| Transparência | Termo de confidencialidade no primeiro acesso e aviso de privacidade com controlador, encarregado, finalidade, base legal e direitos do titular. |
| Proteção da página | Política de segurança de conteúdo (CSP), bloqueio de incorporação em outros sites e nenhum script carregado de terceiros. |

Detalhes em [docs/LGPD.md](docs/LGPD.md).

## Começo rápido

1. Crie um projeto no Firebase, com **Firestore** na região `southamerica-east1` e login por **e-mail/senha**.
2. Publique as regras de `firestore.rules` no Firestore.
3. Abra o `configurador.html` no navegador, cole o `firebaseConfig` do projeto e preencha órgão, marca e UBS.
4. Publique a pasta `public` no Cloudflare Pages com o comando de build `node scripts/gerar-config.mjs` e a variável `APP_CONFIG` gerada pelo configurador.
5. Crie a primeira pessoa da coordenação pelo console do Firebase. A partir daí, a equipe é cadastrada pelo próprio sistema.

O passo a passo completo está em [docs/IMPLANTACAO.md](docs/IMPLANTACAO.md). Todas as opções estão em [docs/CONFIGURACAO.md](docs/CONFIGURACAO.md).

![Configurador](docs/img/configurador.png)

## Configuração em um exemplo

```json
{
  "firebase": { "apiKey": "...", "authDomain": "seu-projeto.firebaseapp.com", "projectId": "seu-projeto" },
  "orgao": { "nome": "Secretaria Municipal de Saúde de Município Exemplo", "municipio": "Município Exemplo", "uf": "UF" },
  "encarregado": { "nome": "Nome do encarregado", "email": "encarregado@exemplo.gov.br" },
  "marca": { "nomeSistema": "VacIM", "corPrimaria": "#0e7a3c", "logo": "marca/logo.png" },
  "ubs": ["UBS Centro", "UBS Vila Nova"]
}
```

## Estrutura

```
public/index.html           o sistema inteiro, sem etapa de build
public/vendor/              Firebase, Chart.js e SheetJS, servidos pelo próprio site
public/_headers             cabeçalhos de segurança (Cloudflare Pages e Netlify)
public/marca/               logotipo da secretaria
configurador.html           formulário que gera a configuração (funciona sem internet)
firestore.rules             regras de segurança do banco
scripts/gerar-config.mjs    monta o config.json no deploy
config.exemplo.json         modelo da configuração
exemplos/                   formato para importar crianças de outro sistema
tests/                      testes das regras no emulador e de ponta a ponta no Chrome
docs/                       implantação, configuração e LGPD
```

## Testes

Precisam de Node 18+, Java 11+ (para o emulador do Firestore) e Python 3 com Playwright.

```bash
npm install
pip install playwright openpyxl && python3 -m playwright install chromium
npm run test:regras   # firestore.rules no emulador oficial (47 verificações)
npm run test:e2e      # o sistema inteiro num navegador de verdade (48 verificações)
```

Os testes usam um Firebase simulado e só dados fictícios. Nenhum projeto real é tocado. Para usar o Chrome instalado no computador, defina `CHROME=/caminho/do/chrome`.

## Contribuir

Veja [CONTRIBUTING.md](CONTRIBUTING.md). Falhas de segurança devem ser relatadas como descrito em [SECURITY.md](SECURITY.md), nunca em issue pública.

## Origem

O VacIM foi criado por José Mário Bezerra de Menezes Neto para a Secretaria Municipal de Saúde de Passagem Franca (MA) e aberto para que outros municípios possam usar e melhorar. Faz parte da mesma família do [CEFarM](https://github.com/jmariobz/cefarm), do [PeDiM](https://github.com/jmariobz/pedim), do [RiFaM](https://github.com/jmariobz/rifam) e do [PoEM](https://github.com/jmariobz/poem).

## Licença

[MIT](LICENSE). Use, adapte e redistribua livremente, mantendo o aviso de copyright. A pasta `public/vendor` traz o [Firebase JS SDK](https://github.com/firebase/firebase-js-sdk) (licença Apache 2.0), o [Chart.js](https://github.com/chartjs/Chart.js) (licença MIT) e o [SheetJS](https://github.com/SheetJS/sheetjs) (licença Apache 2.0).

O uso do sistema não transfere a responsabilidade pelo tratamento de dados: cada órgão que o implanta é o controlador dos dados que registra e responde pelo cumprimento da LGPD.
