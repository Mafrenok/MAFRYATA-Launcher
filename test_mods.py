import tempfile,unittest,hashlib
from unittest.mock import patch
from pathlib import Path
import mods
class TestMods(unittest.TestCase):
    def test_save(self):
        def api(path):
            vid=path.split('/')[-1]
            return dict(project_id=vid[0],id=vid,name=vid,version_number=vid,loaders=['fabric'],game_versions=['1.21'],dependencies=[dict(dependency_type='required',project_id='b',version_id='b1')] if vid.startswith('a') else [],files=[dict(primary=True,filename=vid+'.jar',hashes={'sha512':hashlib.sha512(vid.encode()).hexdigest()})])
        def get(f,path):path.write_bytes(path.stem.encode())
        with tempfile.TemporaryDirectory() as t, patch.object(mods,'api',api),patch.object(mods,'download',get):
            r=Path(t)
            save=lambda pins:mods.sync(r,'1.21','fabric',pins,lambda s:None)
            names=lambda:{p.name for p in (r/'mods').iterdir()}
            save({'a':'a1'})
            (r/'mods'/'own.jar').touch()
            self.assertEqual(names(),{'a1.jar','b1.jar','own.jar'})
            with patch.object(mods,'download',side_effect=IOError):
                self.assertRaises(IOError,save,{'a':'a2'})
            self.assertEqual(names(),{'a1.jar','b1.jar','own.jar'})
            self.assertRaises(ValueError,save,{'a':'a1','b':'b2'})
            save({'a':'a2'})
            self.assertEqual(names(),{'a2.jar','b1.jar','own.jar'})
            save({})
            self.assertEqual(names(),{'own.jar'})
    def test_paths(self):
        for s in ('../x.jar','x.exe','a:b.jar','..\\x.jar'):
            self.assertRaises(ValueError,mods.filename,s)
    def test_catalog(self):
        import engine,json,datetime
        with patch.object(engine.m.utils,'get_version_list',return_value=[dict(id='1.21',type='release',releaseTime=datetime.datetime.now())]):
            self.assertEqual(json.loads(json.dumps(engine.run({'op':'catalog'}))),[{'id':'1.21','type':'release'}])
