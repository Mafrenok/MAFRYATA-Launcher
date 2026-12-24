"""Rebuild the small client-side agent with JDK 17+ and Python 3."""
from pathlib import Path
import os, hashlib, zipfile, shutil, subprocess, tempfile, urllib.request, sys
root = Path(__file__).resolve().parent
sha = 'ed825d10ab1399c8c0cb669e688cf0c8c82629b4c8399b58352b68e92ca10fcb'
# A private namespace avoids a collision with a loader's own version of ASM.
src, dst = b'org/objectweb/asm', b'mafryata/internal'
assert len(src)==len(dst)
manifest = ('Manifest-Version: 1.0\r\nPremain-Class: mafryata.menu.Agent\r\n'
            'Boot-Class-Path: mafryata-menu.jar\r\n\r\n')
def compile_menu():
    with tempfile.TemporaryDirectory() as t:
        tmp=Path(t)
        asm=tmp/'asm.jar'
        if len(sys.argv)>1:
            shutil.copyfile(sys.argv[1],asm)
        else:
            urllib.request.urlretrieve('https://repo.maven.apache.org/maven2/org/ow2/asm/asm/9.10.1/asm-9.10.1.jar',asm)
        if hashlib.sha256(asm.read_bytes()).hexdigest()!=sha:
            raise ValueError('ASM checksum')
        classes=tmp/'classes'
        classes.mkdir()
        compiler=['javac'] if shutil.which('javac') else ['java','-m','jdk.compiler/com.sun.tools.javac.Main']
        release=['-source','8','-target','8','-bootclasspath',sys.argv[2]] if len(sys.argv)>2 else ['--release','8']
        subprocess.run([*compiler,*release,'-encoding','UTF-8','-g:none','-d',str(classes),'-cp',str(asm),
                        *map(str,sorted((root/'src').rglob('*.java')))],check=True)
        with zipfile.ZipFile(root.parent/'mafryata-menu.jar','w') as jar:
            def put(name,data):
                if name.endswith('.class'):
                    name=name.replace(src.decode(),dst.decode())
                    data=data.replace(src,dst)
                jar.writestr(zipfile.ZipInfo(name),data,compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
            put('META-INF/MANIFEST.MF',manifest.encode())
            with zipfile.ZipFile(asm) as dep:
                for name in sorted(dep.namelist()):
                    if name.startswith('org/objectweb/asm/') and name.endswith('.class'):
                        put(name,dep.read(name))
            for path in sorted(classes.rglob('*.class')):
                put(path.relative_to(classes).as_posix(),path.read_bytes())
            for name in ['ASM-LICENSE.txt','versions.txt','winter.jpg','controls.png']:
                put(name,(root/name).read_bytes())
if __name__=='__main__': compile_menu()
