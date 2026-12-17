import json, hashlib, tempfile, re, zipfile, requests
from pathlib import Path
from urllib.parse import urlsplit
from functools import lru_cache

session=requests.Session()
session.headers['User-Agent']='Mafrenok/MafryataLauncher/0.3.0 (github.com/Mafrenok/MAFRYATA-Launcher)'
def api(path,**params):
    r=session.get('https://api.modrinth.com/v2/'+path,params=params,timeout=30)
    r.raise_for_status()
    return r.json()

def ident(s):
    if not re.fullmatch('[A-Za-z0-9_-]+',s):raise ValueError('Неверный ID')
    return s

def search(mc,loader,q,page,category):
    facets=[['project_type:mod'],['versions:'+mc],['categories:'+loader],['client_side:required','client_side:optional']]
    if category in ('animals','building','dimensions','rpg'):
        q=(category+' '+q).strip()
        category=''
    if category:facets.append(['categories:'+category])
    return api('search',query=q,facets=json.dumps(facets),limit=20,offset=int(page)*20,index='relevance' if q else 'downloads')

def versions(p,mc,loader):
    rows=api('project/'+ident(p)+'/version',game_versions=json.dumps([mc]),loaders=json.dumps([loader]))
    return sorted([v for v in rows if mc in v['game_versions'] and loader in v['loaders'] and any(f['filename'].endswith('.jar') for f in v['files'])],key=lambda v:v['date_published'],reverse=True)

def filename(s):
    if not re.fullmatch(r'[^<>:"/\\|?*\x00-\x1f]+\.jar',s) or s.startswith('.'):raise ValueError('Некорректное имя JAR')
    return s

def digest(p):
    with p.open('rb') as f:return hashlib.file_digest(f,'sha512').hexdigest()

def download(f,to):
    url=urlsplit(f['url'])
    if url.scheme!='https' or url.hostname!='cdn.modrinth.com':raise ValueError('Недопустимый адрес файла')
    with session.get(f['url'],stream=True,timeout=60,allow_redirects=False) as r:
        r.raise_for_status()
        with to.open('xb') as out:
            for part in r.iter_content(131072):
                out.write(part)
                if out.tell()>f['size']:raise ValueError('Превышен размер файла')
    if to.stat().st_size!=f['size'] or digest(to)!=f['hashes']['sha512'] or not zipfile.is_zipfile(to):
        raise ValueError('Повреждён файл '+to.name)

def sync(root,mc,loader,pins,notify=print):
    folder=root/'mods'
    folder.mkdir(exist_ok=True,parents=True)
    db=root/'mafryata-mods.json'
    old=json.loads(db.read_text('utf8')) if db.exists() else {}
    plan={}
    queue=list(pins.items())
    while queue:
        p,vid=queue.pop(0)
        if not p and vid:p=api('version/'+ident(vid))['project_id']
        if not p:raise ValueError('Обязательная зависимость без ID')
        if p in plan:
            if vid and plan[p]['id']!=vid:raise ValueError('Конфликт версий '+p)
            continue
        notify('Проверяю зависимости • '+p)
        if vid:v=api('version/'+ident(vid))
        else:
            rows=versions(p,mc,loader)
            if not rows:raise ValueError('Нет подходящей версии '+p)
            v=next((a for a in rows if a['version_type']=='release'),rows[0])
        if v['project_id']!=p or (vid and v['id']!=vid) or mc not in v['game_versions'] or loader not in v['loaders']:
            raise ValueError('Версия несовместима с '+mc+' '+loader)
        plan[p]=v
        for d in v['dependencies']:
            if d['dependency_type']=='required':queue.append((d.get('project_id'),d.get('version_id')))
    for v in plan.values():
        for d in v['dependencies']:
            if d['dependency_type']=='incompatible' and any((d.get('version_id')==a['id'] if d.get('version_id') else d.get('project_id')==a['project_id']) for a in plan.values()):
                raise ValueError('Несовместимые моды • '+v['name'])
    managed={}
    disabled=set()
    for key,info in old.items():
        path=folder/filename(info['file'])
        if not path.exists() and path.with_suffix('.jar.disabled').exists():
            path=path.with_suffix('.jar.disabled')
            disabled.add(key)
        if path.exists():
            if path.is_symlink() or digest(path)!=info['hash']:raise ValueError('Файл изменён вручную • '+path.name)
            managed[path]=info['hash']
    with tempfile.TemporaryDirectory(dir=root) as tmp:
        stage=Path(tmp)
        new={}
        keep=set()
        names=set()
        for p,v in plan.items():
            f=next(f for f in sorted(v['files'],key=lambda f:not f['primary']) if f['filename'].endswith('.jar'))
            dest=folder/filename(f['filename'])
            original=dest.name
            if p in disabled:dest=dest.with_suffix('.jar.disabled')
            if dest.name.lower() in names or (dest.exists() and dest not in managed) or dest.is_symlink():raise ValueError('Файл уже существует • '+dest.name)
            names.add(dest.name.lower())
            sha=f['hashes']['sha512']
            if managed.get(dest)==sha:keep.add(dest)
            else:
                notify('Скачиваю • '+dest.name)
                download(f,stage/dest.name)
            new[p]=dict(file=original,hash=sha,id=v['id'],title=v['name'],direct=p in pins,number=v['version_number'])
        backup=stage/'previous'
        backup.mkdir()
        placed=[]
        try:
            for path in managed.keys()-keep:path.rename(backup/path.name)
            for path in list(stage.glob('*.jar'))+list(stage.glob('*.jar.disabled')):
                target=folder/path.name
                path.rename(target)
                placed.append(target)
            temp=stage/'manifest'
            temp.write_text(json.dumps(new,ensure_ascii=False,indent=2),'utf8')
            temp.replace(db)
        except Exception:
            for path in placed:path.unlink(missing_ok=True)
            for path in backup.iterdir():path.rename(folder/path.name)
            raise
    return new
