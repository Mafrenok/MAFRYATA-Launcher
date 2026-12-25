"""Attach Mafryata only to the client started by this launcher."""
import base64
import hashlib
import os
from pathlib import Path
import re
from tempfile import NamedTemporaryFile
from urllib.request import urlopen
import zipfile

AGENT = Path(__file__).resolve().with_name('mafryata-menu.jar')
NAMES = ('TitleScreen', 'Minecraft', 'TextureManager', 'DynamicTexture',
         'ResourceLocation', 'NativeImage', 'RenderType', 'guiTextured', 'GuiComponent')

def mappings(data):
    """Extract the small set of type names needed by obfuscated snapshots."""
    items = {}
    for line in data.decode('utf-8').splitlines():
        if not line.startswith(' ') and line.endswith(':') and ' -> ' in line:
            full, short = line[:-1].split(' -> ', 1)
            if full.startswith(('net.minecraft.client.', 'net.minecraft.resources.', 'com.mojang.blaze3d.')):
                items[full.rsplit('.', 1)[-1]] = short
        if ' guiTextured(net.minecraft.resources.ResourceLocation) -> ' in line:
            items['guiTextured'] = line.split()[-1]
    if 'Identifier' in items:
        items['ResourceLocation'] = items['Identifier']
    if not all(name in items for name in NAMES[:6]):
        return ''
    types = [items.get(name, '-') for name in NAMES]
    if any(not re.fullmatch(r'[A-Za-z0-9_.-]+', value) for value in types):
        return ''
    return ' '.join(types)

def snapshot_names(info, directory):
    entry = info.get('downloads', {}).get('client_mappings', {})
    digest = entry.get('sha1', '')
    url = entry.get('url', '')
    if not re.fullmatch('[a-f0-9]{40}', digest) or url not in (
        f'https://piston-data.mojang.com/v1/objects/{digest}/client.txt',
        f'https://launcher.mojang.com/v1/objects/{digest}/client.txt'):
        return ''
    cache = directory/(digest+'.names')
    if cache.is_file():
        names = cache.read_text('ascii')
        if re.fullmatch(r'[A-Za-z0-9_.-]+( [A-Za-z0-9_.-]+){8}', names):
            return names
    with urlopen(url, timeout=12) as response:
        raw = response.read(24*1024*1024)
    if hashlib.sha1(raw).hexdigest()!=digest:
        return ''
    names = mappings(raw)
    if names:
        directory.mkdir(exist_ok=True, parents=True)
        cache.write_text(names, encoding='ascii')
    return names

def store_player(image, directory):
    # A different profile or a failed render must never reuse the previous player's skin.
    prefix = 'data:image/png;base64,'
    if not isinstance(image, str) or len(image)>5600000 or not image.startswith(prefix):
        raise ValueError('Invalid portrait')
    data = base64.b64decode(image[len(prefix):], validate=True)
    if len(data)>4194304 or not data.startswith(bytes.fromhex('89504e470d0a1a0a0000000d4948445200000660000007f8')):
        raise ValueError('Expected a 1632x2040 PNG')
    directory.mkdir(parents=True, exist_ok=True)
    with NamedTemporaryFile(dir=directory, delete=False) as stream:
        stream.write(data)
    try:
        os.replace(stream.name, directory/'player.png')
    finally:
        Path(stream.name).unlink(missing_ok=True)

def menu_arguments(options, root, mc, info, log):
    if not options.get('gameMenu',True):
        return []
    if not AGENT.is_file() or not zipfile.is_zipfile(AGENT):
        log('Меню Mafryata недоступно. Открываю стандартное меню.')
        return []
    directory = root/'config'/'mafryata-menu'
    args = ['-javaagent:'+str(AGENT)+'='+mc]
    if info.get('type')=='snapshot' and info.get('javaVersion',{}).get('majorVersion',8)<=8:
        # Old PoseStack snapshots use the same compatibility renderer as 1.16.
        args[0] = '-javaagent:'+str(AGENT)+'=1.16'
    elif info.get('type')=='snapshot':
        try:
            names = snapshot_names(info, directory)
            if names:
                args.append('-Dmafryata.names='+names)
        except Exception:
            log('Снапшот без таблицы имён. При несовместимости сохранится обычное меню.')
    if options.get('menuPlayer'):
        try:
            store_player(options['menuPlayer'], directory)
            args.append('-Dmafryata.player=true')
        except (OSError,ValueError):
            log('Игра запустится без персонажа в меню.')
    image = options.get('gameImage')
    if image:
        try:
            prefix='data:image/jpeg;base64,'
            if len(image)>20*1024*1024 or not image.startswith(prefix):
                raise ValueError('format')
            data = base64.b64decode(image[len(prefix):],validate=True)
            if not data.startswith(b'\xff\xd8\xff') or not data.endswith(b'\xff\xd9'):
                raise ValueError('jpeg')
            directory.mkdir(exist_ok=True,parents=True)
            with NamedTemporaryFile(dir=directory,delete=False) as stream:
                stream.write(data)
            os.replace(stream.name, directory/'background.jpg')
            args.append('-Dmafryata.custom=true')
        except (OSError,ValueError,TypeError):
            log('Не удалось открыть свой фон. Выбран зимний фон.')
    log('Меню Mafryata · '+mc)
    return args
