# Histórico de versões

O formato segue [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e as versões seguem [Versionamento Semântico](https://semver.org/lang/pt-BR/).

## [1.0.0] - 2026-12-06

Primeira versão pública.

### Funcionalidades
- Caderneta digital por criança, organizada pelos marcos de idade do calendário de 0 a 12 meses.
- Aprazamento automático, considerando a idade e o intervalo mínimo desde a dose anterior da mesma vacina.
- Sinalização de datas impossíveis (antes do nascimento ou da dose anterior), que deixam de contar como aplicadas.
- Registro rápido de vacinas com "hoje", "ontem" ou outra data, e registro de várias doses de uma visita.
- Lista de crianças com filtros por situação, ACS e UBS, busca por nome ou CPF e linha do tempo por marco.
- Agenda em calendário e em lista, com atrasadas e previstas para os próximos 30 dias.
- Painel com cobertura por UBS ou por ACS, situação das doses, atrasos por agente e pendências.
- Exportação para Excel.
- Gestão da equipe pela coordenação: cadastro com convite por e-mail, troca de UBS e desativação.
- Importação de crianças de outro sistema por arquivo JSON.
- Guia de primeiro acesso, tema claro e escuro e uso confortável no celular.

### White label
- Nome do sistema, órgão, município, cor, logotipo, nome do perfil de coordenação e lista de UBS definidos em `config.json`.
- Paleta de cores calculada a partir de uma cor, com texto ajustado para manter o contraste.
- `configurador.html` para gerar a configuração e o logotipo sem editar arquivos.
- `scripts/gerar-config.mjs` para montar a configuração no deploy a partir da variável `APP_CONFIG`.

### Segurança e LGPD
- Nenhuma credencial no código: chaves do Firebase vêm da configuração do deploy.
- Login individual com Firebase Authentication, sessão restrita à aba e encerramento após 15 minutos sem uso.
- Regras do Firestore separando os dados por UBS no servidor, com validação de formato e autoria.
- Nenhum dado guardado no navegador: sem `localStorage`, cookie ou cópia offline do banco.
- CPF mascarado na tela e na exportação; visualização do número completo registrada.
- Coleção `auditoria` só de acréscimo, sem nome ou CPF da criança.
- Termo de confidencialidade no primeiro acesso e aviso de privacidade a partir da configuração.
- CSP, bloqueio de incorporação e bibliotecas servidas pelo próprio site.

### Testes
- Regras do Firestore no emulador oficial (47 verificações).
- Sistema inteiro no Chrome com Firebase simulado e dados fictícios (48 verificações).
