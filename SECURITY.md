# Segurança

O VacIM guarda dados pessoais e de saúde de crianças. Se encontrar uma falha de segurança, **não abra uma issue pública**.

Use o botão **Report a vulnerability** na aba **Security** deste repositório (relato privado do GitHub). Descreva o problema, como reproduzir e o impacto que você enxerga. A resposta inicial vem em até 7 dias.

## Escopo

- Formas de uma UBS ler, alterar ou excluir crianças de outra UBS.
- Formas de entrar sem conta ativa, de se promover a coordenação ou de mudar a própria UBS.
- Formas de alterar ou apagar registros da auditoria, ou de registrar ações em nome de outra pessoa.
- Dados das crianças que fiquem gravados no aparelho depois de sair do sistema.
- Injeção de código (XSS) a partir de dados cadastrados.
- Falhas nas regras de `firestore.rules`.

## Fora do escopo

- A `apiKey` do Firebase aparecer no navegador. Ela identifica o projeto e é pública por natureza; a proteção está nas regras do Firestore e no login.
- Contas criadas por terceiros no Firebase Authentication sem documento ativo em `usuarios`. Elas não acessam nenhum dado.
- Falhas de uma implantação específica causadas por configuração do próprio órgão (regras antigas ou em modo de teste, chave sem restrição, contas compartilhadas). Nesses casos, avise o órgão responsável.

## Para quem implanta

Siga [docs/IMPLANTACAO.md](docs/IMPLANTACAO.md) e a lista de verificação de [docs/LGPD.md](docs/LGPD.md).
