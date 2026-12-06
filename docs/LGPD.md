# LGPD

O VacIM trata dados pessoais e de saúde de crianças. A Lei nº 13.709/2018 (LGPD) considera esses dados sensíveis e exige cuidado reforçado (arts. 11 e 14). Este documento separa o que o sistema faz do que cabe a cada secretaria.

## Papéis

- **Controlador**: a secretaria que implanta o VacIM. É ela que decide sobre o tratamento e responde pela LGPD.
- **Operador**: o Google (Firebase), que guarda os dados em nome da secretaria.
- **Autor do software**: não tem acesso a nenhuma implantação nem aos dados registrados.

## Base legal

Execução de políticas públicas e tutela da saúde, em procedimento realizado por profissionais e serviços de saúde (art. 7º, III e VIII; art. 11, II, "b" e "f"; art. 23), sempre no melhor interesse da criança (art. 14). O tratamento não depende de consentimento, porque a base legal é outra. O aviso de privacidade do sistema explica isso aos usuários.

## Dados tratados

| Titular | Dados | Onde ficam |
|---|---|---|
| Criança | nome, CPF ou Cartão SUS, data de nascimento, UBS, ACS e datas das vacinas | coleção `vacinacao_criancas` |
| Usuário | nome, e-mail, perfil, UBS e preferências de tela | coleção `usuarios` e Firebase Authentication |
| Usuário | ações feitas no sistema, com data e hora | coleção `auditoria` |

## O que o sistema faz

- login individual e encerramento após 15 minutos sem uso;
- separação por UBS garantida pelas regras do banco, não só pela tela;
- registro de quem cadastrou, alterou, excluiu, exportou ou viu um CPF completo (coleção `auditoria`);
- CPF mascarado na tela e na planilha exportada;
- termo de confidencialidade no primeiro acesso e aviso de privacidade sempre visível;
- nenhum dado das crianças salvo no aparelho (sem localStorage, sem cópia offline);
- nenhuma credencial no código e nenhuma biblioteca carregada de servidores de terceiros.

Detalhes técnicos:

- **Separação por UBS**: as regras do Firestore conferem o perfil e a UBS de quem pede cada registro. Uma UBS não lê, não altera e não move crianças de outra; só a coordenação vê todas.
- **Auditoria**: só se acrescenta. Nem a coordenação altera ou apaga registros pelo sistema. Guarda o código interno da criança, nunca o nome ou o CPF.
- **Exportação**: a planilha sai com CPF mascarado, depois de um alerta sobre o cuidado com o arquivo, e fica registrada.
- **Sessão**: o login vale só para a aba aberta. O Firebase guarda o token da sessão no `sessionStorage` dessa aba, que some ao fechá-la. Nenhum dado das crianças fica no aparelho.

## Lista de verificação para quem implanta

- [ ] Nomear e divulgar o encarregado de dados (art. 41)
- [ ] Definir a política de retenção (por quanto tempo manter os registros depois de 1 ano de idade)
- [ ] Elaborar o Relatório de Impacto à Proteção de Dados (RIPD), recomendado para dados de saúde de crianças
- [ ] Aceitar os termos de tratamento de dados do Google Cloud na conta do projeto
- [ ] Orientar as equipes e revisar periodicamente quem tem acesso
- [ ] Publicar o `firestore.rules` e conferir que o banco não está em "modo de teste"
- [ ] Restringir a chave do Firebase ao endereço do sistema
- [ ] Desativar no mesmo dia o acesso de quem sair da equipe
- [ ] Revisar a coleção `auditoria` periodicamente

## Direitos do titular

Os responsáveis pela criança podem pedir confirmação, acesso, correção ou informações sobre o uso dos dados (art. 18), na UBS ou com o encarregado. A correção é feita na caderneta. A exclusão de um registro, quando cabível, é feita pela UBS ou pela coordenação e fica registrada na auditoria.
