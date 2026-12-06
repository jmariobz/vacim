/* Firebase simulado para os testes de ponta a ponta.
   Substitui as bibliotecas reais do Firebase no navegador de teste, guarda
   tudo em memória e gera crianças FICTÍCIAS com datas relativas a hoje.
   Nenhum nome, CPF ou data aqui pertence a uma pessoa real. */
(function () {
  // ---------- gerador determinístico ----------
  let semente = 20261206;
  const aleat = () => ((semente = (semente * 1103515245 + 12345) % 2147483648) / 2147483648);
  const escolhe = (l) => l[Math.floor(aleat() * l.length)];
  const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
  const diasAtras = (n) => { const d = new Date(hoje); d.setDate(d.getDate() - n); return d; };
  const somaDias = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

  const NOMES = ['Alice', 'Miguel', 'Helena', 'Arthur', 'Laura', 'Davi', 'Valentina', 'Gael', 'Cecília', 'Theo', 'Maitê', 'Ravi', 'Liz', 'Noah', 'Aurora', 'Bento', 'Isis', 'Levi', 'Melissa', 'Benício'];
  const SOBRENOMES = ['Exemplo', 'Ficção', 'Teste', 'Modelo', 'Amostra', 'Demonstração', 'Simulado', 'Protótipo'];
  const ACS = { 'UBS Centro': ['Ana Fictícia', 'Bruno Exemplo'], 'UBS Vila Nova': ['Carla Modelo', 'Dario Teste'], 'UBS Jardim': ['Elisa Amostra'] };
  // marcos do calendário em dias aproximados, para gerar doses plausíveis
  const ESQ = [['bcg', 2], ['hepb', 1], ['penta1', 61], ['vip1', 61], ['pneumo1', 61], ['rota1', 61], ['meningo1', 92],
    ['penta2', 122], ['vip2', 122], ['pneumo2', 122], ['rota2', 122], ['meningo2', 153], ['penta3', 183], ['vip3', 183], ['influenza', 183], ['fa', 275]];

  const criancas = {};
  let n = 0;
  const ubsLista = [['UBS Centro', 26], ['UBS Vila Nova', 3], ['UBS Jardim', 1]];
  ubsLista.forEach(([ubs, qtd]) => {
    for (let i = 0; i < qtd; i++) {
      n++;
      const idade = 20 + Math.floor(aleat() * 330);
      const nasc = diasAtras(idade);
      const doses = {};
      const atrasa = aleat() < 0.35; // parte das crianças fica com dose atrasada
      ESQ.forEach(([k, dia]) => {
        const prevista = somaDias(nasc, dia);
        if (prevista >= hoje) return;
        if (atrasa && dia > 60 && dia + 40 > idade - 30) return;
        doses[k] = iso(somaDias(prevista, Math.floor(aleat() * 6)) > hoje ? hoje : somaDias(prevista, Math.floor(aleat() * 6)));
      });
      const id = 'f_' + String(n).padStart(3, '0');
      criancas[id] = {
        id, nome: escolhe(NOMES) + ' ' + escolhe(SOBRENOMES) + ' ' + escolhe(SOBRENOMES),
        cpf: '999.' + String(100 + n).padStart(3, '0') + '.' + String(400 + n).padStart(3, '0') + '-' + String(n % 100).padStart(2, '0'),
        nasc: iso(nasc), acs: escolhe(ACS[ubs]), ubs, doses
      };
    }
  });
  // a primeira criança tem CPF conhecido, usado nos testes de máscara
  criancas.f_001.cpf = '999.123.456-01';
  criancas.f_001.nome = 'Alice Exemplo Teste';

  const store = {
    usuarios: {
      u1: { nome: 'Ana Fictícia', email: 'ana@exemplo.test', perfil: 'ubs', ubs: 'UBS Centro', ativo: true },
      u2: { nome: 'Coordenação Exemplo', email: 'coord@exemplo.test', perfil: 'coord', ativo: true, termoVersao: '2026-12', prefs: { guiaVisto: true } },
      u3: { nome: 'Pessoa Inativa', email: 'inativo@exemplo.test', perfil: 'ubs', ubs: 'UBS Centro', ativo: false },
      u4: { nome: 'Sem e-mail no cadastro', perfil: 'ubs', ubs: 'UBS Jardim', ativo: true }
    },
    vacinacao_criancas: criancas,
    auditoria: {}
  };
  window.__store = store; window.__writes = []; window.__criados = [];

  // ---------- Firestore em memória ----------
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const ouvintes = [];
  const avisa = () => ouvintes.forEach((f) => f());
  function docRef(col, id) {
    return {
      id,
      get: async () => ({ exists: !!store[col][id], data: () => clone(store[col][id]) }),
      set: async (d, opt) => { store[col][id] = clone(d); __writes.push(['set', col, id, clone(d), opt || null]); avisa(); },
      update: async (d) => {
        if (!store[col][id]) { const e = new Error('not found'); e.code = 'not-found'; throw e; }
        Object.entries(d).forEach(([k, v]) => {
          if (k.includes('.')) { const [a, b] = k.split('.'); store[col][id][a] = store[col][id][a] || {}; store[col][id][a][b] = v; } else store[col][id][k] = v;
        });
        __writes.push(['update', col, id, clone(d)]); avisa();
      },
      delete: async () => { delete store[col][id]; __writes.push(['delete', col, id]); avisa(); }
    };
  }
  function consulta(col, filtros) {
    const docs = () => Object.entries(store[col]).filter(([, d]) => filtros.every(([f, v]) => d[f] === v)).map(([i, d]) => ({ id: i, data: () => clone(d) }));
    return {
      where: (f, op, v) => consulta(col, [...filtros, [f, v]]),
      doc: (id) => docRef(col, id),
      get: async () => { const l = docs(); return { forEach: (fn) => l.forEach(fn) }; },
      add: async (d) => { const id = 'a' + Math.random().toString(36).slice(2); store[col][id] = clone(d); __writes.push(['add', col, id, clone(d)]); },
      onSnapshot: (cb) => {
        const roda = () => { const l = docs(); cb({ forEach: (fn) => l.forEach(fn) }); };
        ouvintes.push(roda); setTimeout(roda, 10);
        return () => { const i = ouvintes.indexOf(roda); if (i >= 0) ouvintes.splice(i, 1); };
      }
    };
  }
  const db = {
    collection: (c) => consulta(c, []),
    batch: () => { const ops = []; return { set: (r, d) => ops.push([r, d]), commit: async () => { for (const [r, d] of ops) await r.set(d); } }; }
  };

  // ---------- Authentication ----------
  const contas = { 'ana@exemplo.test': 'u1', 'coord@exemplo.test': 'u2', 'inativo@exemplo.test': 'u3' };
  let aviso = null, usuario = null;
  const auth = {
    setPersistence: async () => {},
    onAuthStateChanged: (cb) => { aviso = cb; setTimeout(() => cb(usuario), 0); },
    signInWithEmailAndPassword: async (e, p) => {
      if (p !== 'senha-de-teste' || !contas[e]) { const er = new Error('x'); er.code = 'auth/invalid-credential'; throw er; }
      usuario = { uid: contas[e], email: e }; aviso(usuario);
    },
    signOut: async () => { usuario = null; aviso(null); },
    sendPasswordResetEmail: async () => {}
  };
  const authCadastro = {
    setPersistence: async () => {}, signOut: async () => {},
    createUserWithEmailAndPassword: async (e, p) => {
      if (contas[e]) { const er = new Error('x'); er.code = 'auth/email-already-in-use'; throw er; }
      const uid = 'n' + Math.random().toString(36).slice(2, 8); contas[e] = uid; __criados.push([e, uid, p.length]); return { user: { uid } };
    }
  };
  const fs = () => db; fs.FieldValue = { serverTimestamp: () => ({ __ts: true }) };
  const au = () => auth; au.Auth = { Persistence: { SESSION: 'session', NONE: 'none' } };
  window.firebase = { initializeApp: (cfg, nome) => (nome ? { auth: () => authCadastro } : {}), auth: au, firestore: fs };
})();
