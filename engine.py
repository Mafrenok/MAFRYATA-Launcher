import sys,os,subprocess,webbrowser
from pathlib import Path
from http.server import BaseHTTPRequestHandler,HTTPServer
import minecraft_launcher_lib as m
from minecraft_launcher_lib import mod_loader, microsoft_account as ms
from legacy import *
import mods
from menu_launch import menu_arguments

def emit(key,value):
    print(json.dumps({key:value}),flush=True)
def log(s):emit('log',str(s))
def auth(cid):
    if not re.fullmatch('[a-fA-F0-9-]{36}',cid):raise ValueError('Для Microsoft требуется Client ID приложения')
    class Handler(BaseHTTPRequestHandler):
        def log_message(self,*a):pass
        def do_GET(self):
            self.server.reply=self.path
            self.send_response(200)
            self.end_headers()
            self.wfile.write(b'You can return to Mafryata.')
    with HTTPServer(('127.0.0.1',0),Handler) as server:
        redirect='http://localhost:'+str(server.server_port)+'/'
        link,state,verifier=ms.get_secure_login_data(cid,redirect)
        webbrowser.open(link)
        server.timeout=180
        server.handle_request()
        code=ms.parse_auth_code_url(redirect[:-1]+getattr(server,'reply',''),state)
        return ms.complete_login(cid,None,redirect,code,verifier)

def run(a):
    op=a['op']
    if op=='catalog':return [dict(id=v['id'],type=v['type']) for v in m.utils.get_version_list() if v['type'] in ('release','snapshot')]
    if op=='skin':
        name,img,slim=public_skin(a['name'])
        buf=io.BytesIO()
        img.save(buf,'PNG')
        return dict(slim=slim,skin='data:image/png;base64,'+base64.b64encode(buf.getvalue()).decode())
    root=Path(a['root'])
    mc=a['mc']
    loader=a['loader']
    if not re.fullmatch('[a-zA-Z0-9_. +_-]+',mc) or '..' in mc or mc.startswith('.'):raise ValueError('Выбери версию Minecraft')
    if op=='search':return mods.search(mc,loader,a['q'],a['page'],a['category'])
    if op=='versions':
        return {p:[dict(id=v['id'],name=v['version_number'],type=v['version_type']) for v in mods.versions(p,mc,loader)] for p in a['projects']}
    if op=='sync':return mods.sync(root,mc,loader,a['pins'],log)
    if op=='packs':
        facets=[['project_type:resourcepack'],['versions:'+mc]]
        if a.get('resolution'):facets.append(['categories:'+a['resolution']])
        return mods.api('search',query=a['q'],facets=json.dumps(facets),limit=20,offset=a['page']*20)
    if op=='addpack':
        rows=mods.api('project/'+mods.ident(a['project'])+'/version',game_versions=json.dumps([mc]),loaders='["minecraft"]')
        for row in rows:
            for f in row['files']:
                name=f['filename']
                if not re.fullmatch(r'[\w .()+-]+\.zip',name) or name.startswith('.'):continue
                dest=root/'resourcepacks'/name
                with mods.tempfile.TemporaryDirectory(dir=dest.parent) as tmp:
                    file=Path(tmp)/name
                    mods.download(f,file)
                    with mods.zipfile.ZipFile(file) as z:
                        if 'pack.mcmeta' not in z.namelist():continue
                    if dest.exists():raise ValueError('Уже установлен')
                    file.rename(dest)
                return 'Установлено • '+name
        raise ValueError('Не найден совместимый ZIP')
    if op=='pack':
        c=a['color']
        sha=PACKS[c]
        name='MafryataPVP-v0.1-'+c+'.zip'
        data=mods.session.get(SITE+'downloads/'+name,timeout=60).content
        if hashlib.sha256(data).hexdigest()!=sha:raise ValueError('Не совпала сумма ресурс-пака')
        target=root/'resourcepacks'/name
        target.parent.mkdir(exist_ok=True)
        with target.open('xb') as f:f.write(data)
        return 'Установлено • '+name
    if op!='play':raise ValueError(op)
    nick=a['nickname']
    if not re.fullmatch('[a-zA-Z0-9_]{3,16}',nick):raise ValueError('Ник • 3–16 латинских букв, цифр или _')
    opts=dict(username=nick,uuid=offline_uuid(nick),token='0',launcherName='Mafryata',launcherVersion='0.4.1',jvmArguments=['-Xmx%dG'%min(64,max(1,int(a['ram'])))])
    if a.get('java'):opts['executablePath']=a['java']
    if a.get('width') and a.get('height'):opts.update(customResolution=True,resolutionWidth=str(int(a['width'])),resolutionHeight=str(int(a['height'])))
    if a.get('jvm'):opts['jvmArguments']+=a['jvm'].split()
    if a.get('server'):
        host,port=parse_server(a['server'])
        if uses_quick_play(mc):opts.update(quickPlayMultiplayer=f'{host}:{port}')
        else:opts.update(server=host,port=str(port))
    if a.get('online'):
        log('Вход Microsoft в браузере')
        try:user=auth(a['cid'])
        except Exception:raise ValueError('Не удалось войти. Проверь Client ID, разрешения Minecraft и лицензию.') from None
        opts.update(username=user['name'],uuid=user['id'],token=user['access_token'])
    maximum=1
    def setmax(n):
        nonlocal maximum
        maximum=max(1,n)
    cb=dict(setStatus=log,setMax=setmax,setProgress=lambda n:emit('progress',n/maximum))
    log('Установка Minecraft '+mc)
    m.install.install_minecraft_version(mc,str(root),callback=cb)
    version=mc
    info=json.loads((root/'versions'/mc/(mc+'.json')).read_text('utf8'))
    opts['jvmArguments']+=menu_arguments(a,root,mc,info,log)
    if loader!='vanilla':
        java=m.runtime.get_executable_path(info.get('javaVersion',{}).get('component','jre-legacy'),str(root))
        version=mod_loader.get_mod_loader(loader).install(mc,str(root),java=a.get("java") or java,callback=cb)
    cmd=m.command.get_minecraft_command(version,str(root),opts)
    if a.get("fullscreen"):cmd.append("--fullscreen")
    proc=subprocess.Popen(cmd,cwd=root,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True,encoding='utf8',errors='replace',creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
    emit('started',True)
    for line in proc.stdout:
        if not a.get('online'):log(line.rstrip()[:500])
    if proc.wait():raise ValueError('Код выхода '+str(proc.returncode)+' • проверь logs/latest.log')
    return 'Игра закрыта'
if __name__=='__main__':
    try:emit('result',run(json.loads(sys.stdin.buffer.readline())))
    except Exception as e:emit('error',str(e) or type(e).__name__)
