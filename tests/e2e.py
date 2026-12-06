"""Testes de ponta a ponta do VacIM num navegador de verdade (Playwright).

Usa o Firebase simulado (tests/firebase-simulado.js) e só dados fictícios.
Nada aqui toca em um projeto Firebase real.

    python3 tests/e2e.py              # roda as verificações
    python3 tests/e2e.py --capturas   # também atualiza as imagens de docs/img

Para usar o Chrome do computador: CHROME=/caminho/do/chrome python3 tests/e2e.py
"""
import asyncio, functools, http.server, json, os, socketserver, sys, threading
from pathlib import Path
from playwright.async_api import async_playwright

RAIZ = Path(__file__).resolve().parent.parent
PUBLIC = RAIZ / 'public'
SIMULADO = (RAIZ / 'tests' / 'firebase-simulado.js').read_text(encoding='utf-8')
CAPTURAS = '--capturas' in sys.argv
IMG = RAIZ / 'docs' / 'img'

def config(cor='#2a78d6', logo='', **extra):
    c = {
        'firebase': {'apiKey': 'chave-de-teste', 'authDomain': 'demo-vacim.firebaseapp.com', 'projectId': 'demo-vacim'},
        'orgao': {'nome': 'Secretaria Municipal de Saúde de Município Exemplo', 'municipio': 'Município Exemplo', 'uf': 'UF'},
        'encarregado': {'nome': 'Encarregada Fictícia', 'email': 'encarregado@exemplo.test'},
        'localDados': 'São Paulo (southamerica-east1)',
        'marca': {'corPrimaria': cor, 'logo': logo},
        'ubs': ['UBS Centro', 'UBS Vila Nova', 'UBS Jardim'],
    }
    c.update(extra)
    return json.dumps(c, ensure_ascii=False)

falhas = []
def ok(cond, msg):
    print(('OK   ' if cond else 'FALHA') + ' ' + msg)
    if not cond: falhas.append(msg)

def servidor():
    class Silencioso(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    h = functools.partial(Silencioso, directory=str(PUBLIC))
    s = socketserver.TCPServer(('127.0.0.1', 0), h)
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s, 'http://127.0.0.1:%d/index.html' % s.server_address[1]

async def abrir(navegador, url, cfg, largura=1280, altura=800):
    ctx = await navegador.new_context(accept_downloads=True, locale='pt-BR', timezone_id='America/Fortaleza', viewport={'width': largura, 'height': altura})
    pg = await ctx.new_page()
    pg.erros = []
    pg.on('console', lambda m: m.type == 'error' and pg.erros.append(m.text))
    pg.on('pageerror', lambda e: pg.erros.append(str(e)))
    pg.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
    async def rota(r):
        u = r.request.url
        if u.endswith('/config.json'): return await r.fulfill(body=cfg, content_type='application/json')
        if 'vendor/firebase-app-compat.js' in u: return await r.fulfill(body=SIMULADO, content_type='text/javascript')
        if 'vendor/firebase-auth-compat.js' in u or 'vendor/firebase-firestore-compat.js' in u:
            return await r.fulfill(body='', content_type='text/javascript')
        await r.continue_()
    await pg.route('**/*', rota)
    await pg.goto(url); await pg.wait_for_timeout(600)
    return pg

async def entrar(pg, email, senha='senha-de-teste'):
    await pg.fill('#loginEmail', email); await pg.fill('#loginSenha', senha)
    await pg.click('#btnEntrar'); await pg.wait_for_timeout(500)

async def foto(pg, nome):
    if CAPTURAS:
        await pg.evaluate("document.getElementById('toast').className=''")
        await pg.wait_for_timeout(350)
        await pg.screenshot(path=str(IMG / (nome + '.png')))

async def main():
    srv, url = servidor()
    IMG.mkdir(parents=True, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--lang=pt-BR'], env=dict(os.environ, LANG='pt_BR.UTF-8', LANGUAGE='pt_BR'))

        # ---------- login, termo e equipe de UBS ----------
        pg = await abrir(b, url, config())
        ok(await pg.is_enabled('#btnEntrar'), 'tela de login pronta')
        ok(await pg.evaluate("document.title") == 'VacIM · Município Exemplo', 'nome padrão VacIM')
        await foto(pg, 'login')
        await pg.click('.login-lgpd .btn-link-cloud')
        t = await pg.text_content('.prose')
        ok('Município Exemplo' in t and 'encarregado@exemplo.test' in t and 'southamerica-east1' in t, 'aviso de privacidade com dados da configuração')
        await foto(pg, 'privacidade')
        await pg.keyboard.press('Escape')

        await entrar(pg, 'ana@exemplo.test', 'errada')
        ok('incorretos' in await pg.text_content('#loginErro'), 'senha errada recusada')
        await entrar(pg, 'inativo@exemplo.test')
        ok('liberado' in await pg.text_content('#loginErro'), 'usuário inativo não entra')
        await entrar(pg, 'ana@exemplo.test')
        ok(await pg.is_visible('#btnAceite'), 'termo de confidencialidade no primeiro acesso')
        await pg.keyboard.press('Escape')
        ok(await pg.is_visible('#btnAceite'), 'termo não fecha com Esc')
        await pg.click('#btnAceite'); await pg.wait_for_timeout(500)
        if await pg.is_visible('#guia'): await pg.click('.g-foot .btn-ghost')
        ok(await pg.is_visible('#app'), 'sistema abre após o aceite')
        ok(await pg.evaluate('dados.length') == 26, 'UBS vê só as próprias crianças')
        ok(not await pg.is_visible('#btnEquipe'), 'equipe de UBS não vê a gestão de equipe')
        u1 = await pg.evaluate('__store.usuarios.u1')
        ok(u1.get('termoVersao') == '2026-12' and u1['prefs'].get('guiaVisto'), 'aceite e guia gravados no cadastro do usuário')
        await pg.evaluate("filtrarStatus('atr')"); await foto(pg, 'criancas'); await pg.evaluate("filtrarStatus('')")

        await pg.evaluate("abrirCaderneta('f_001')"); await pg.wait_for_timeout(300)
        ok(await pg.text_content('#cpfCad') == '***.123.456-**', 'CPF mascarado na caderneta')
        await foto(pg, 'caderneta')
        await pg.click('#cpfCadBtn')
        ok(await pg.text_content('#cpfCad') == '999.123.456-01', 'CPF completo só sob demanda')

        await pg.evaluate("setDose('f_001','tv1',hojeLocal())"); await pg.wait_for_timeout(200)
        d = await pg.evaluate('__store.vacinacao_criancas.f_001')
        ok(d['doses'].get('tv1') and d.get('atualizadoPor') == 'u1', 'dose gravada com o autor')
        await pg.evaluate("setDose('f_001','tv1','')"); await pg.wait_for_timeout(200)
        d = await pg.evaluate('__store.vacinacao_criancas.f_001')
        ok('tv1' not in d['doses'], 'dose apagada também na nuvem')

        await pg.evaluate('abrirCadastro()'); await pg.wait_for_timeout(200)
        await pg.fill('#inNome', 'Criança Nova Fictícia'); await pg.fill('#inNasc', await pg.evaluate('hojeLocal()'))
        await pg.click('.sheet-foot .btn-primary'); await pg.wait_for_timeout(300)
        nova = await pg.evaluate("Object.values(__store.vacinacao_criancas).find(c=>c.nome==='Criança Nova Fictícia')")
        ok(nova and nova['ubs'] == 'UBS Centro' and nova['criadoPor'] == 'u1', 'cadastro novo fica na UBS do usuário')
        await pg.evaluate('fecharModal()')

        await pg.evaluate("aba('agenda')"); await pg.wait_for_timeout(400); await foto(pg, 'agenda')
        await pg.evaluate("aba('painel')"); await pg.wait_for_timeout(900)
        ok(await pg.evaluate('!!charts.ubs'), 'gráficos do painel')
        await foto(pg, 'painel')
        async with pg.expect_download() as dl: await pg.evaluate('exportarExcel()')
        planilha = RAIZ / 'tests' / '.export-teste.xlsx'
        await (await dl.value).save_as(str(planilha))
        await pg.evaluate('toggleTheme()')
        ok(await pg.evaluate('__store.usuarios.u1.prefs.tema') in ('dark', 'light'), 'tema salvo no cadastro, não no aparelho')

        acoes = await pg.evaluate('Object.values(__store.auditoria).map(a=>a.acao)')
        for a in ['sessao_iniciada', 'aceite_termo', 'ver_cpf', 'registrar_dose', 'apagar_dose', 'cadastrar_crianca', 'exportar_excel']:
            ok(a in acoes, 'auditoria: ' + a)
        aud = await pg.evaluate('JSON.stringify(Object.values(__store.auditoria))')
        ok('999.123' not in aud and 'Alice' not in aud, 'auditoria sem nome nem CPF')

        await pg.evaluate('fazerLogout()'); await pg.wait_for_timeout(400)
        r = await pg.evaluate("({d:dados.length,u:usuarioAtual,l:document.getElementById('listaCriancas').innerHTML.length})")
        ok(r['d'] == 0 and r['u'] is None and r['l'] == 0, 'sair apaga os dados da memória e da tela')

        # ---------- coordenação: equipe e importação ----------
        await entrar(pg, 'coord@exemplo.test')
        ok(await pg.evaluate('dados.length') == 31, 'coordenação vê todas as UBS')
        ok(await pg.is_visible('#btnEquipe'), 'coordenação vê a gestão de equipe')
        await pg.click('#btnEquipe'); await pg.wait_for_timeout(300)
        await foto(pg, 'equipe')
        await pg.click('#modal .sheet-foot .btn-primary'); await pg.wait_for_timeout(200)
        await pg.fill('#eqNome', 'Bia Fictícia'); await pg.fill('#eqEmail', 'Bia@Exemplo.test'); await pg.fill('#eqUbs', 'UBS Jardim')
        await pg.click('#btnEqSalvar'); await pg.wait_for_timeout(400)
        bia = await pg.evaluate("Object.values(__store.usuarios).find(u=>u.email==='bia@exemplo.test')")
        criados = await pg.evaluate('window.__criados')
        ok(bia and bia['ubs'] == 'UBS Jardim' and bia['ativo'] and bia['criadoPor'] == 'u2', 'coordenação cadastra pessoa')
        ok(criados and criados[0][2] >= 30, 'conta criada com senha aleatória que ninguém vê')
        ok(await pg.evaluate("usuarioAtual&&usuarioAtual.uid==='u2'"), 'coordenação continua logada')
        await pg.click('#modal .sheet-foot .btn-primary'); await pg.wait_for_timeout(200)
        await pg.fill('#eqNome', 'Duplicada'); await pg.fill('#eqEmail', 'bia@exemplo.test'); await pg.fill('#eqUbs', 'UBS Jardim')
        await pg.click('#btnEqSalvar'); await pg.wait_for_timeout(300)
        ok('Já existe' in await pg.text_content('#errEqEmail'), 'e-mail repetido bloqueado')
        await pg.evaluate("desenharEquipe();editarMembro('u4')"); await pg.wait_for_timeout(200)
        await pg.fill('#eqUbs', 'UBS Centro'); await pg.uncheck('#eqAtivo'); await pg.click('#btnEqSalvar'); await pg.wait_for_timeout(300)
        u4 = await pg.evaluate('__store.usuarios.u4')
        ok(u4['ubs'] == 'UBS Centro' and u4['ativo'] is False, 'edita cadastro antigo sem e-mail')
        ok(await pg.evaluate("document.querySelector('#modal .ag-item:disabled')!==null"), 'coordenação não edita a si mesma')
        acoes = await pg.evaluate('Object.values(__store.auditoria).map(a=>a.acao)')
        ok('criar_usuario' in acoes and 'editar_usuario' in acoes, 'auditoria da equipe')
        await pg.evaluate('fecharModal()')

        imp = json.loads((RAIZ / 'exemplos' / 'importacao.exemplo.json').read_text(encoding='utf-8'))
        lote = [dict(imp[0], id='imp_%d' % i, nome='Importada Fictícia %d' % i) for i in range(5)]
        lote += [dict(imp[0], id='f_002'), {'id': 'ruim', 'nome': 'Sem data'}]
        await pg.evaluate("async t=>{await importarBase(new File([t],'base.json'))}", json.dumps(lote))
        await pg.wait_for_timeout(500)
        ok(await pg.evaluate('dados.length') == 36, 'importação traz as novas e ignora repetidas e incompletas')

        await pg.evaluate("clearTimeout(inatT);inatT=setTimeout(()=>fazerLogout('inatividade'),100)")
        await pg.wait_for_timeout(700)
        ok('sem uso' in await pg.text_content('#loginErro'), 'sessão encerra por inatividade')
        ok(await pg.evaluate('[localStorage.length,sessionStorage.length]') == [0, 0], 'nada gravado no navegador')
        ok(not pg.erros, 'console sem erros ' + str(pg.erros[:2]))

        # ---------- marca: cor clara, logo inválida, configuração vazia ----------
        pg = await abrir(b, url, config('#ffd23f', 'https://site-externo.test/logo.png', marca={'nomeSistema': 'Vacina Exemplo', 'corPrimaria': '#ffd23f', 'logo': 'https://site-externo.test/logo.png'}))
        r = await pg.evaluate("({on:getComputedStyle(document.documentElement).getPropertyValue('--on-accent').trim(),img:document.querySelectorAll('.logo img').length,n:document.querySelector('.mk-nome').textContent})")
        ok(r['on'] == '#101828', 'cor clara recebe texto escuro')
        ok(r['img'] == 0, 'logo de site externo é ignorada')
        ok(r['n'] == 'Vacina Exemplo', 'nome do sistema personalizado')
        pg = await abrir(b, url, config('nao-e-cor'))
        ok(await pg.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()") == '#2a78d6', 'cor inválida volta ao padrão')

        # ---------- celular ----------
        if CAPTURAS:
            pg = await abrir(b, url, config(), 390, 844)
            await entrar(pg, 'ana@exemplo.test'); await pg.click('#btnAceite'); await pg.wait_for_timeout(500)
            if await pg.is_visible('#guia'): await pg.click('.g-foot .btn-ghost')
            await foto(pg, 'celular-lista')
            await pg.evaluate("abrirCaderneta('f_001')"); await foto(pg, 'celular-caderneta')

        # ---------- configurador ----------
        ctx = await b.new_context(accept_downloads=True, locale='pt-BR', viewport={'width': 1280, 'height': 900})
        pg = await ctx.new_page(); erros = []
        pg.on('pageerror', lambda e: erros.append(str(e))); pg.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
        await pg.goto((RAIZ / 'configurador.html').as_uri())
        await pg.fill('#snippet', 'const firebaseConfig = { apiKey: "chave", authDomain: "demo.firebaseapp.com", projectId: "demo", appId: "1:1:web:1" };')
        await pg.click('text=Preencher os campos')
        await pg.fill('#orgNome', 'Secretaria Municipal de Saúde de Município Exemplo'); await pg.fill('#orgUf', 'ux')
        await pg.fill('#encEmail', 'encarregado@exemplo.test'); await pg.fill('#ubs', 'UBS Centro\nUBS  Centro\nUBS Jardim')
        cfg = json.loads(await pg.input_value('#saida'))
        ok(cfg['firebase']['projectId'] == 'demo' and cfg['orgao']['uf'] == 'UX' and cfg['ubs'] == ['UBS Centro', 'UBS Jardim'], 'configurador monta o JSON')
        await pg.fill('#mkCor', '#fff7d6'); ok('texto escuro' in await pg.text_content('#corAviso'), 'configurador avisa sobre cor clara')
        await pg.fill('#mkCor', '#0e7a3c')
        if CAPTURAS: await pg.screenshot(path=str(IMG / 'configurador.png'))
        ok(not erros, 'configurador sem erros')
        await b.close()
    srv.shutdown()

    # planilha exportada: CPF mascarado
    try:
        import openpyxl
        ws = openpyxl.load_workbook(planilha)['Acompanhamento']
        col = [c.value for c in ws[1]].index('CPF (mascarado)')
        vals = [r[col].value for r in ws.iter_rows(min_row=2) if r[col].value]
        ok(vals and all(v.startswith('***') for v in vals), 'Excel sai com CPF mascarado')
    except ImportError:
        print('(openpyxl ausente: verificação do Excel pulada)')
    finally:
        planilha.unlink(missing_ok=True)

    print('\n%d falha(s)' % len(falhas))
    sys.exit(1 if falhas else 0)

asyncio.run(main())
