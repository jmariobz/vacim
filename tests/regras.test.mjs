// Testes das regras de segurança (firestore.rules) no emulador oficial do Firestore.
// Rode com: npm run test:regras   (precisa de Java 11+; o npm baixa o emulador)
// Só dados fictícios. O projeto "demo-vacim" é local e não existe na nuvem.
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { readFileSync } from 'node:fs';
import { doc, getDoc, setDoc, updateDoc, deleteDoc, addDoc, collection, getDocs, query, where, serverTimestamp } from 'firebase/firestore';

const env = await initializeTestEnvironment({ projectId: 'demo-vacim', firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 } });
await env.withSecurityRulesDisabled(async (ctx) => {
  const db = ctx.firestore();
  await setDoc(doc(db, 'usuarios/ana'), { nome: 'Ana', perfil: 'ubs', ubs: 'UBS Centro', ativo: true });
  await setDoc(doc(db, 'usuarios/bia'), { nome: 'Bia', perfil: 'ubs', ubs: 'UBS Gato', ativo: true });
  await setDoc(doc(db, 'usuarios/coord'), { nome: 'Coord', perfil: 'coord', ativo: true });
  await setDoc(doc(db, 'usuarios/inativo'), { nome: 'X', perfil: 'ubs', ubs: 'UBS Centro', ativo: false });
  // registro legado, como veio do sistema antigo
  await setDoc(doc(db, 'vacinacao_criancas/r_1'), { id: 'r_1', nome: 'Criança Centro', cpf: '999.111.222-33', nasc: '2026-03-10', acs: 'X', ubs: 'UBS Centro', doses: { bcg: '2026-03-16' } });
  await setDoc(doc(db, 'vacinacao_criancas/g_1'), { id: 'g_1', nome: 'Criança Gato', cpf: '', nasc: '2026-01-10', acs: 'Y', ubs: 'UBS Gato', doses: {} });
  await setDoc(doc(db, 'vacinacao_criancas/_meta'), { versao: 'x' });
});
const ana = env.authenticatedContext('ana').firestore();
const coord = env.authenticatedContext('coord').firestore();
const inativo = env.authenticatedContext('inativo').firestore();
const anon = env.unauthenticatedContext().firestore();
let falhas = 0, total = 0;
async function t(nome, p) { total++; try { await p; console.log('OK  ', nome); } catch (e) { falhas++; console.log('FALHA', nome, e.message.slice(0, 120)); } }
const nova = (id, ubs, uid, extra = {}) => ({ id, nome: 'Nova', cpf: '', nasc: '2026-11-01', acs: '', ubs, doses: {}, criadoEm: serverTimestamp(), criadoPor: uid, atualizadoEm: serverTimestamp(), atualizadoPor: uid, ...extra });

await t('UBS lista só a própria UBS', assertSucceeds(getDocs(query(collection(ana, 'vacinacao_criancas'), where('ubs', '==', 'UBS Centro')))));
await t('UBS não lista a coleção inteira', assertFails(getDocs(collection(ana, 'vacinacao_criancas'))));
await t('UBS não lista outra UBS', assertFails(getDocs(query(collection(ana, 'vacinacao_criancas'), where('ubs', '==', 'UBS Gato')))));
await t('UBS não lê criança de outra UBS', assertFails(getDoc(doc(ana, 'vacinacao_criancas/g_1'))));
await t('coordenação lista tudo', assertSucceeds(getDocs(collection(coord, 'vacinacao_criancas'))));
await t('usuário inativo não lê', assertFails(getDocs(query(collection(inativo, 'vacinacao_criancas'), where('ubs', '==', 'UBS Centro')))));
await t('sem login não lê', assertFails(getDocs(query(collection(anon, 'vacinacao_criancas'), where('ubs', '==', 'UBS Centro')))));
await t('UBS cadastra na própria UBS', assertSucceeds(setDoc(doc(ana, 'vacinacao_criancas/c_1'), nova('c_1', 'UBS Centro', 'ana'))));
await t('UBS não cadastra em outra UBS', assertFails(setDoc(doc(ana, 'vacinacao_criancas/c_2'), nova('c_2', 'UBS Gato', 'ana'))));
await t('não aceita campo extra', assertFails(setDoc(doc(ana, 'vacinacao_criancas/c_3'), nova('c_3', 'UBS Centro', 'ana', { senha: 'x' }))));
await t('não aceita autor falso', assertFails(setDoc(doc(ana, 'vacinacao_criancas/c_4'), nova('c_4', 'UBS Centro', 'bia'))));
await t('não aceita id diferente do documento', assertFails(setDoc(doc(ana, 'vacinacao_criancas/c_5'), nova('outro', 'UBS Centro', 'ana'))));
const upd = (x = {}) => ({ id: 'r_1', nome: 'Criança Centro', cpf: '999.111.222-33', nasc: '2026-03-10', acs: 'X', ubs: 'UBS Centro', doses: { hepb: '2026-03-16' }, atualizadoEm: serverTimestamp(), atualizadoPor: 'ana', ...x });
await t('UBS atualiza registro legado (troca doses)', assertSucceeds(updateDoc(doc(ana, 'vacinacao_criancas/r_1'), upd())));
await t('UBS não move criança para outra UBS', assertFails(updateDoc(doc(ana, 'vacinacao_criancas/r_1'), upd({ ubs: 'UBS Gato' }))));
await t('ninguém altera quem cadastrou', assertFails(updateDoc(doc(ana, 'vacinacao_criancas/c_1'), { ...upd({ id: 'c_1' }), criadoPor: 'bia' })));
await t('UBS não edita outra UBS', assertFails(updateDoc(doc(ana, 'vacinacao_criancas/g_1'), upd({ id: 'g_1', ubs: 'UBS Gato' }))));
await t('coordenação move criança de UBS', assertSucceeds(updateDoc(doc(coord, 'vacinacao_criancas/g_1'), upd({ id: 'g_1', ubs: 'UBS Centro', atualizadoPor: 'coord' }))));
await t('UBS não exclui de outra UBS', assertFails(deleteDoc(doc(env.authenticatedContext('bia').firestore(), 'vacinacao_criancas/r_1'))));
await t('UBS exclui da própria UBS', assertSucceeds(deleteDoc(doc(ana, 'vacinacao_criancas/c_1'))));
await t('usuário lê o próprio cadastro', assertSucceeds(getDoc(doc(ana, 'usuarios/ana'))));
await t('UBS não lê cadastro de outro usuário', assertFails(getDoc(doc(ana, 'usuarios/bia'))));
await t('usuário salva preferência', assertSucceeds(updateDoc(doc(ana, 'usuarios/ana'), { 'prefs.tema': 'dark' })));
await t('usuário registra aceite do termo', assertSucceeds(updateDoc(doc(ana, 'usuarios/ana'), { termoVersao: '2026-12', termoAceitoEm: serverTimestamp() })));
await t('usuário não vira coordenação', assertFails(updateDoc(doc(ana, 'usuarios/ana'), { perfil: 'coord' })));
await t('usuário não troca de UBS', assertFails(updateDoc(doc(ana, 'usuarios/ana'), { ubs: 'UBS Gato' })));
await t('inativo não se reativa', assertFails(updateDoc(doc(inativo, 'usuarios/inativo'), { ativo: true })));
await t('ninguém cria usuário pelo sistema', assertFails(setDoc(doc(ana, 'usuarios/novo'), { perfil: 'coord', ativo: true })));
const aud = (uid) => ({ uid, email: 'a@a', perfil: 'ubs', ubs: 'UBS Centro', acao: 'ver_cpf', em: serverTimestamp(), criancaId: 'r_1' });
await t('auditoria: registra a própria ação', assertSucceeds(addDoc(collection(ana, 'auditoria'), aud('ana'))));
await t('auditoria: não registra em nome de outro', assertFails(addDoc(collection(ana, 'auditoria'), aud('bia'))));
await t('auditoria: UBS não lê', assertFails(getDocs(collection(ana, 'auditoria'))));
await t('auditoria: coordenação lê', assertSucceeds(getDocs(collection(coord, 'auditoria'))));
await t('coleção desconhecida fechada', assertFails(setDoc(doc(coord, 'outra/x'), { a: 1 })));
console.log(`\n${total - falhas}/${total} verificações de crianças, usuários e auditoria`);
await env.cleanup();
if (falhas) process.exit(1);
