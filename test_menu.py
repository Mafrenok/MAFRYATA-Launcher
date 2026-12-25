import base64
import json
from pathlib import Path
import unittest
from tempfile import TemporaryDirectory
from unittest.mock import patch
import zipfile

import menu_launch
import engine

class TestMenu(unittest.TestCase):
    def test_packaging(self):
        package = json.loads(Path('package.json').read_text(encoding='utf-8'))
        for item in ['menu_launch.py', menu_launch.AGENT.name]:
            self.assertIn(item, package['build']['extraResources'])
        with zipfile.ZipFile(menu_launch.AGENT) as jar:
            self.assertIsNone(jar.testzip())
            for item in ['winter.jpg','controls.png','versions.txt','ASM-LICENSE.txt']:
                expected=(Path('menu')/item).read_bytes()
                if item.endswith('.txt'):
                    expected=expected.replace(b'\r\n',b'\n')
                self.assertEqual(jar.read(item), expected)
            self.assertIn('mafryata/menu/Agent.class', jar.namelist())
            self.assertNotIn('org/objectweb/asm/ClassReader.class', jar.namelist())

    def test_wardrobe_portrait(self):
        import io
        from PIL import Image
        with TemporaryDirectory() as tmp:
            profile = Path(tmp)
            def launch(image,enabled=True):
                return menu_launch.menu_arguments(dict(menuPlayer=image,gameMenu=enabled),
                                                  profile,'1.21.11',{},lambda _:None)
            with io.BytesIO() as buf:
                Image.new("RGBA",(1632,2040),(62,22,96,255)).save(buf,"PNG")
                data=buf.getvalue()
            encoded='data:image/png;base64,'+base64.b64encode(data).decode()
            png=profile/'config'/'mafryata-menu'/'player.png'
            self.assertEqual(launch(encoded,False),[])
            self.assertFalse(png.exists())
            self.assertIn('-Dmafryata.player=true',launch(encoded))
            self.assertEqual(png.read_bytes(),data)
            for invalid in ('',None,'data:image/png;base64,YWJj','broken'):
                self.assertNotIn('-Dmafryata.player=true',launch(invalid))
            self.assertEqual(list(png.parent.iterdir()),[png])

    def test_custom_and_default(self):
        with TemporaryDirectory() as tmp:
            path = Path(tmp)
            def args(data):
                return menu_launch.menu_arguments(data, path, '1.8.9', {}, lambda s:None)
            self.assertEqual(args({'gameMenu':False}), [])
            raw=Path('menu/winter.jpg').read_bytes()
            custom='data:image/jpeg;base64,'+base64.b64encode(raw).decode()
            self.assertIn('-Dmafryata.custom=true', args({'gameImage':custom}))
            self.assertEqual((path/'config/mafryata-menu/background.jpg').read_bytes(),raw)
            self.assertEqual(len(args({})),1)
            self.assertEqual(len(args({'gameImage':'bad'})),1)

    @patch('engine.log')
    @patch('engine.emit')
    @patch('engine.m.install.install_minecraft_version')
    @patch('engine.m.runtime.get_executable_path',return_value='java')
    @patch('engine.mod_loader.get_mod_loader')
    @patch('engine.m.command.get_minecraft_command',return_value=['java'])
    @patch('engine.subprocess.Popen')
    def test_play(self, popen, cmd, loader, *other):
        popen.return_value.stdout=[]
        popen.return_value.wait.return_value=0
        with TemporaryDirectory() as tmp:
            for version in ['1.0','1.8.9','1.16.5','1.21.11','26.4','26.4.1']:
                folder=Path(tmp)/'versions'/version
                folder.mkdir(parents=True)
                (folder/(version+'.json')).write_text('{}')
                for platform in ['vanilla','fabric','forge','quilt','neoforge']:
                    engine.run(dict(root=tmp,mc=version,op='play',nickname='Player',loader=platform,ram=2))
                    opts=cmd.call_args.args[2]
                    self.assertEqual([v for v in opts['jvmArguments'] if v.startswith('-javaagent:')],
                                     ['-javaagent:'+str(menu_launch.AGENT)+'='+version])
            self.assertFalse((Path(tmp)/'mods').exists())
