$ErrorActionPreference = "Stop"
Invoke-WebRequest https://www.python.org/ftp/python/3.13.9/python-3.13.9-embed-amd64.zip -OutFile python.zip
Expand-Archive python.zip runtime -Force
Set-Content runtime/python313._pth -Encoding ascii -Value "python313.zip","." ,"Lib/site-packages"
python -m pip install --only-binary=:all: --target runtime/Lib/site-packages -r requirements.txt
if ($LASTEXITCODE) { throw 'Runtime setup failed' }
