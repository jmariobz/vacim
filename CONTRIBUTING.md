# Como contribuir com o VacIM

Contribuições são bem-vindas, principalmente de quem usa o sistema no dia a dia: equipes de vacinação, agentes comunitários, enfermagem e coordenação de imunização.

## Antes de começar

- Para mudanças grandes, abra uma issue explicando a ideia. Assim dá para conversar antes de você investir tempo.
- Nunca inclua dados reais (nomes, CPF, Cartão SUS, datas de nascimento, capturas de tela de implantações, chaves do Firebase) em issues, commits ou imagens. Use dados fictícios, como os de `tests/firebase-simulado.js`.
- Mudanças no calendário vacinal ou nos intervalos entre doses precisam citar a norma do Ministério da Saúde que motivou.

## Princípios do projeto

1. **Um arquivo só e sem build.** O `public/index.html` precisa continuar abrindo em qualquer hospedagem estática, sem etapa de compilação.
2. **Celular simples primeiro.** A equipe registra vacina em aparelho de entrada. Teste em tela pequena.
3. **Segurança no servidor.** Toda regra de acesso precisa estar no `firestore.rules`, com teste em `tests/regras.test.mjs`. Esconder um botão não é controle de acesso.
4. **Nada da secretaria no código.** Nome, logotipo, cores e unidades vêm do `config.json`; pessoas e crianças vêm do banco.
5. **Sem armazenamento no navegador.** Nada de `localStorage`, cookie ou cópia offline de dados de saúde.
6. **Português do Brasil** nos textos da tela, nos comentários e na documentação.

## Testes

```bash
npm install
pip install playwright openpyxl && python3 -m playwright install chromium
npm test
```

Mudou as regras? Acrescente verificações em `tests/regras.test.mjs` ou `tests/regras-equipe.test.mjs`. Mudou um fluxo da tela? Acrescente em `tests/e2e.py`. Para atualizar as imagens do README: `npm run capturas`.

## Pull request

- Descreva o problema que resolve e como testou.
- Mantenha o PR focado em um assunto.
- Ao contribuir, você concorda em licenciar sua contribuição sob a licença MIT do projeto.
