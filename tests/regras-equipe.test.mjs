// Testes das regras de segurança (firestore.rules) no emulador oficial do Firestore.
// Rode com: npm run test:regras   (precisa de Java 11+; o npm baixa o emulador)
// Só dados fictícios. O projeto "demo-vacim" é local e não existe na nuvem.
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { readFileSync } from 'node:fs';
import { doc, setDoc, updateDoc, deleteDoc, getDocs, collection, serverTimestamp } from 'firebase/firestore';
const env = await initializeTestEnvironment({ projectId: 'demo-vacim-equipe', firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 } });
await env.withSecurityRulesDisabled(async (ctx) => { const db = ctx.firestore();
  await setDoc(doc(db, 'usuarios/ana'), { nome: 'Ana', perfil: 'ubs', ubs: 'UBS Centro', ativo: true });
  await setDoc(doc(db, 'usuarios/coord'), { nome: 'Coord', perfil: 'coord', ativo: true });
  await setDoc(doc(db, 'usuarios/legado'), { nome: 'Sem email', perfil: 'ubs', ubs: 'UBS Centro', ativo: true }); });
const ana = env.authenticatedContext('ana').firestore(), coord = env.authenticatedContext('coord').firestore();
let f = 0, n = 0; async function t(nome, p) { n++; try { await p; console.log('OK  ', nome); } catch (e) { f++; console.log('FALHA', nome, e.message.slice(0, 100)); } }
const novo = (x = {}) => ({ nome: 'Bia', email: 'bia@exemplo.test', perfil: 'ubs', ubs: 'UBS Gato', ativo: true, criadoEm: serverTimestamp(), criadoPor: 'coord', ...x });
const at = (x) => ({ ...x, atualizadoEm: serverTimestamp(), atualizadoPor: 'coord' });
await t('coord cadastra pessoa', assertSucceeds(setDoc(doc(coord, 'usuarios/bia'), novo())));
await t('coord cadastra outra coord', assertSucceeds(setDoc(doc(coord, 'usuarios/c2'), novo({ perfil: 'coord', ubs: '' }))));
await t('UBS sem UBS informada é recusada', assertFails(setDoc(doc(coord, 'usuarios/x1'), novo({ ubs: '' }))));
await t('perfil inventado é recusado', assertFails(setDoc(doc(coord, 'usuarios/x2'), novo({ perfil: 'admin' }))));
await t('não cria já com termo aceito', assertFails(setDoc(doc(coord, 'usuarios/x3'), novo({ termoVersao: '2026-12' }))));
await t('UBS não cadastra ninguém', assertFails(setDoc(doc(ana, 'usuarios/x4'), novo({ criadoPor: 'ana' }))));
await t('coord lista a equipe', assertSucceeds(getDocs(collection(coord, 'usuarios'))));
await t('UBS não lista a equipe', assertFails(getDocs(collection(ana, 'usuarios'))));
await t('coord muda UBS e desativa', assertSucceeds(updateDoc(doc(coord, 'usuarios/ana'), at({ nome: 'Ana', perfil: 'ubs', ubs: 'UBS Gato', ativo: false }))));
await t('coord edita cadastro antigo sem e-mail', assertSucceeds(updateDoc(doc(coord, 'usuarios/legado'), at({ nome: 'Sem email', perfil: 'ubs', ubs: 'UBS Centro', ativo: false }))));
await t('coord não troca e-mail', assertFails(updateDoc(doc(coord, 'usuarios/bia'), at({ email: 'outro@exemplo.test' }))));
await t('coord não altera a si mesma', assertFails(updateDoc(doc(coord, 'usuarios/coord'), at({ ativo: false }))));
await t('coord não mexe no termo de outro', assertFails(updateDoc(doc(coord, 'usuarios/bia'), { termoVersao: 'x' })));
await t('usuário ainda salva preferência', assertSucceeds(updateDoc(doc(env.authenticatedContext('bia').firestore(), 'usuarios/bia'), { 'prefs.tema': 'dark' })));
await t('ninguém apaga usuário', assertFails(deleteDoc(doc(coord, 'usuarios/bia'))));
console.log(`\n${n - f}/${n} regras de equipe passaram`); await env.cleanup(); process.exit(f ? 1 : 0);
