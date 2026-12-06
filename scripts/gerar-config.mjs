// VacIM · Vacinação Infantil Municipal
// Gera public/config.json no deploy, a partir das variáveis de ambiente.
// No Cloudflare Pages: comando de build "node scripts/gerar-config.mjs"
// e diretório de saída "public". As chaves ficam no painel, nunca no código.
//
// Forma recomendada: uma variável APP_CONFIG com o JSON gerado no
// configurador.html. Também aceita variáveis separadas (FIREBASE_API_KEY etc.).
import { writeFileSync } from 'node:fs';

const env = process.env;
let cfg;

if (env.APP_CONFIG) {
  try { cfg = JSON.parse(env.APP_CONFIG); }
  catch (e) { console.error('APP_CONFIG não é um JSON válido: ' + e.message); process.exit(1); }
} else {
  cfg = {
    firebase: {
      apiKey: env.FIREBASE_API_KEY || '',
      authDomain: env.FIREBASE_AUTH_DOMAIN || '',
      projectId: env.FIREBASE_PROJECT_ID || '',
      storageBucket: env.FIREBASE_STORAGE_BUCKET || '',
      messagingSenderId: env.FIREBASE_MESSAGING_SENDER_ID || '',
      appId: env.FIREBASE_APP_ID || ''
    },
    orgao: { nome: env.ORGAO_NOME || '', municipio: env.ORGAO_MUNICIPIO || '', uf: env.ORGAO_UF || '' },
    encarregado: { nome: env.ENCARREGADO_NOME || '', email: env.ENCARREGADO_EMAIL || '' },
    marca: {
      nomeSistema: env.MARCA_NOME || '',
      publico: env.MARCA_PUBLICO || '',
      corPrimaria: env.MARCA_COR || '',
      logo: env.MARCA_LOGO || '',
      rotuloCoordenacao: env.MARCA_COORDENACAO || ''
    },
    ubs: (env.UBS_LISTA || '').split(';').map((s) => s.trim()).filter(Boolean)
  };
  if (env.POLITICA_RETENCAO) cfg.retencao = env.POLITICA_RETENCAO;
  if (env.LOCAL_DADOS) cfg.localDados = env.LOCAL_DADOS;
}

const fb = cfg.firebase || {};
const faltando = ['apiKey', 'authDomain', 'projectId'].filter((k) => !fb[k]);
if (faltando.length) {
  console.error('Configuração incompleta. Faltam em firebase: ' + faltando.join(', '));
  process.exit(1);
}
if (!cfg.orgao || !cfg.orgao.nome) console.warn('Aviso: orgao.nome vazio. O aviso de privacidade vai mostrar um texto genérico.');
if (!cfg.encarregado || (!cfg.encarregado.nome && !cfg.encarregado.email)) console.warn('Aviso: encarregado de dados não informado (LGPD art. 41).');

writeFileSync(new URL('../public/config.json', import.meta.url), JSON.stringify(cfg, null, 2));
console.log('config.json gerado para ' + (cfg.orgao && cfg.orgao.nome || fb.projectId));
