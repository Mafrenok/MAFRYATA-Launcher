import hashlib, uuid, re, io, json, base64
from urllib.request import urlopen
from urllib.error import HTTPError, URLError
from PIL import Image, ImageDraw, ImageOps
def offline_uuid(nickname: str) -> str:
    """UUID для офлайн-режима (так же, как его считает сам Minecraft)."""
    digest = bytearray(hashlib.md5(f"OfflinePlayer:{nickname}".encode("utf-8")).digest())
    digest[6] = (digest[6] & 0x0F) | 0x30  # версия 3
    digest[8] = (digest[8] & 0x3F) | 0x80  # вариант RFC 4122
    return str(uuid.UUID(bytes=bytes(digest)))
def uses_quick_play(version_id: str) -> bool:
    """Начиная с 1.20 сервер указывается через --quickPlayMultiplayer."""
    m = re.match(r"^(\d+)\.(\d+)", version_id)
    if m:
        major, minor = int(m.group(1)), int(m.group(2))
        if major == 1:
            return minor >= 20
        return major > 1  # новая схема версий (26.x и т.д.)
    if re.match(r"^\d+w\d+", version_id):  # снапшоты вида 24w14a
        return True
    return False  # старые беты/альфы
def parse_server(address):
    match=re.fullmatch(r'([a-zA-Z0-9_.-]+)(?::([0-9]{1,5}))?',address.strip())
    if not match or not 1<=int(match[2] or 25565)<=65535:
        raise ValueError('Укажи адрес сервера и порт от 1 до 65535.')
    return match[1],int(match[2] or 25565)
SITE='https://mafrenok.github.io/Mafryata.com/'
THEMES={'Purple':'#c4a3ff','Blue':'#83c6ff','Green':'#72e4aa','Pink':'#ffabd5','Red':'#ff8e90'}
PACKS={"Blue": "2b7f4ed31151897fae61d36e3d08c414c421e53ba36cb0cc883a056cc3bb636c", "Green": "d9443905b670d6c81da2413e9bd7fb3be7eecad93e2b20d666ea3acf05974c34", "Pink": "a8651ddc3ce8d4e0b5645a09fdfa25b1646ff5e036c42d0b40d277d6a6e94d0d", "Purple": "248a33266fbe1373cea6cfbee1c8ec43b290eeae60e7c78d792215a2a17b3c96", "Red": "b0a533bd7ed133fbd035429bc6b7ce6ee6ccad92f1c24534f496407d151ddfd4"}
def default_skin():
    skin=Image.new('RGBA',(64,64))
    d=ImageDraw.Draw(skin)
    def rect(x,y,w,h,col):
        d.rectangle((x,y,x+w-1,y+h-1),fill='#'+col)
    for x,y,w,h,c in [(0,0,32,16,'291c36'),(16,16,24,16,'7650d4'),
                      (0,16,16,16,'232038'),(16,48,16,16,'232038'),
                      (40,16,16,16,'815ce4'),(32,48,16,16,'815ce4')]:
        rect(x,y,w,h,c)
    for x,y in [(0,16),(16,48)]:
        rect(x,y+13,16,3,'e8e3ff')
        rect(x,y+12,16,1,'9863ed')
        rect(x+4,y+8,4,2,'37304a')
        rect(x+5,y+8,2,1,'544461')
    for x,y in [(40,16),(32,48)]:
        rect(x,y+13,16,1,'372855')
        rect(x,y+14,16,2,'ffbb92')
        rect(x,y+11,16,1,'b897ff')
        rect(x,y+7,16,2,'52359b')
    rect(20,21,8,10,'28213f')
    rect(16,31,24,1,'38295f')
    for i in (21,26):
        rect(i,20,1,4,'e9dffe')
    for i,v in enumerate(['10001','11011','10101','10001']):
        for j,k in enumerate(v):
            if k=='1':rect(22+j,25+i,1,1,'c49aff')
    rect(8,11,8,5,'ffca9f')
    rect(8,10,8,2,'44273c')
    for x,h in enumerate([4,2,1,2,3,2,1,4]):
        rect(8+x,9,1,h,'352139')
    for x in (9,13):
        rect(x,13,2,1,'ffffff')
        rect(x+(x==9),13,1,2,'532d82')
    rect(11,15,2,1,'da886c')
    rect(40,0,8,8,'9362e4')
    rect(32,8,32,8,'7952d3')
    d.rectangle((40,9,47,15),fill=(0,0,0,0))
    for x in (32,48):
        rect(x+2,10,4,5,'2b213c')
        rect(x+3,11,2,3,'ebbbff')
    return skin
def load_skin(path):
    with Image.open(path) as im:
        if im.format!='PNG' or im.size not in ((64,64),(64,32)):
            raise ValueError('Нужен PNG размером 64×64 или 64×32.')
        skin=im.convert('RGBA')
    if skin.height==32:
        base=Image.new('RGBA',(64,64))
        base.paste(skin)
        for u,v in [(0,16),(40,32)]:
            for a,b,w,h,c in [(4,0,4,4,4),(8,0,4,4,8),(0,4,4,12,8),(4,4,4,12,4),(8,4,4,12,0),(12,4,4,12,12)]:
                base.paste(ImageOps.mirror(skin.crop((u+a,16+b,u+a+w,16+b+h))),(v+c,48+b))
        skin=base
    return skin
def logo():
    img=Image.new('RGBA',(36,36))
    ImageDraw.Draw(img).polygon([(0,34),(0,2),(8,2),(8,7),(14,7),(14,13),(22,13),(22,7),(28,7),(28,2),(36,2),(36,34),(27,34),(27,18),(22,18),(22,24),(14,24),(14,18),(9,18),(9,34)],fill='#c4a3ff')
    return img
def public_skin(name):
    """Read only public Java profile data. Never use the returned ID to log in."""
    name=name.strip()
    if not re.fullmatch(r'[a-zA-Z0-9_]{3,16}',name):
        raise ValueError('Ник должен содержать 3–16 латинских букв, цифр или _.')
    def read(address,limit=131072):
        try:
            with urlopen(address,timeout=10) as response:
                if response.status==204:raise ValueError('Профиль не найден. Проверь ник Java Edition.')
                data=response.read(limit+1)
                if not data or len(data)>limit:raise ValueError('Некорректный ответ Minecraft.')
                return data
        except HTTPError as ex:
            if ex.code in (400,404):raise ValueError('Профиль не найден. Проверь ник Java Edition.') from ex
            if ex.code==429:raise ValueError('Слишком много запросов. Попробуй через минуту.') from ex
            raise ValueError('Сервис Minecraft временно недоступен.') from ex
        except (URLError,OSError) as ex:
            raise ValueError('Не удалось загрузить скин. Проверь подключение к интернету.') from ex
    profile=json.loads(read('https://api.minecraftservices.com/minecraft/profile/lookup/name/'+name))
    ident=profile['id']
    if not re.fullmatch('[0-9a-fA-F]{32}',ident) or profile['name'].lower()!=name.lower():
        raise ValueError('Не удалось подтвердить имя профиля.')
    source=json.loads(read('https://sessionserver.mojang.com/session/minecraft/profile/'+ident))
    if source['id']!=ident or source['name'].lower()!=name.lower():
        raise ValueError('Профиль изменился. Повтори поиск.')
    encoded=next((p['value'] for p in source.get('properties',[]) if p.get('name')=='textures'),None)
    texture=json.loads(base64.b64decode(encoded))['textures'].get('SKIN') if encoded else None
    if not texture:raise ValueError('В профиле нет собственного скина. Выбери другой ник.')
    match=re.fullmatch(r'https?://textures[.]minecraft[.]net/texture/([0-9a-fA-F]{32,64})',texture['url'])
    if not match:raise ValueError('Неизвестный адрес текстуры.')
    raw=read('https://textures.minecraft.net/texture/'+match[1],1048576)
    skin=load_skin(io.BytesIO(raw))
    return source['name'],skin,texture.get('metadata',{}).get('model')=='slim'
