# Avviare l'API (comandi)

## Come verificare la versione di Python installata
Apri il terminale e digita:
```
python --version
```
oppure
```
python -c "import sys; print(sys.version)"
```
La versione consigliata è Python 3.7 o superiore.

Esegui nella cartella del progetto:
cd c:\Users\net\Desktop\SPA_iezzi

## PowerShell (consigliato)
# crea virtualenv
python -m venv .venv

# se PowerShell blocca gli script temporaneamente:
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass

# attiva il venv (PowerShell)
.\.venv\Scripts\Activate.ps1

# aggiorna pip e installa dipendenze
python -m pip install --upgrade pip
pip install flask flask-cors pandas numpy scikit-learn joblib

# avvia il server
python api_server.py

## CMD (se PowerShell dà problemi)
# crea e attiva venv
python -m venv .venv
.\.venv\Scripts\activate.bat

# installa dipendenze e avvia
python -m pip install --upgrade pip
pip install flask flask-cors pandas numpy scikit-learn joblib
python api_server.py

## Se pip fallisce con errori SSL (es. "ssl module in Python is not available")
1. Verifica se il modulo ssl è disponibile:
   python -c "import ssl; print(getattr(ssl, 'OPENSSL_VERSION', 'no-ssl'))"
2. Se non è disponibile:
   - Preferibile: installa la build ufficiale di Python da https://www.python.org/downloads/ (assicurati di includere OpenSSL) e ricrea il venv.
   - Alternativa: usa Anaconda/Miniconda:
       conda create -n spa_env python=3.9
       conda activate spa_env
       conda install openssl
       pip install flask flask-cors pandas numpy scikit-learn joblib
3. Dopo aver sistemato Python/openssl, ricrea e riattiva il virtualenv e reinstalla le dipendenze.

## Se vedi "ImportError: DLL load failed while importing _ssl"

Questo errore indica che l'interprete Python usato dal venv non ha il modulo SSL (OpenSSL) disponibile. Ecco cosa fare — scegli una sola strada.

Opzione A — ripara / usa Conda (se hai Anaconda/Miniconda)
# apri Anaconda Prompt o PowerShell dove `conda` è disponibile
# prova a riparare l'installazione corrente:
conda install -y openssl
conda update -y openssl

# oppure crea ed usa un nuovo ambiente conda (consigliato)
conda create -n spa_env python=3.9 -y
conda activate spa_env
# installa dipendenze
pip install flask flask-cors pandas numpy scikit-learn joblib
# avvia il server (usando l'ambiente conda)
python api_server.py

Opzione B — installa la build ufficiale di Python (consigliato se non vuoi usare conda)
1. Scarica e installa Python da https://www.python.org/downloads/ (Windows installer).
   - Assicurati di selezionare "Add Python to PATH" durante l'installazione.
2. Verifica che ssl funzioni con il nuovo python:
python -c "import ssl; print(getattr(ssl,'OPENSSL_VERSION','NO_SSL'))"
   - Dovresti vedere la versione OpenSSL, non un errore.

3. Nella cartella del progetto rimuovi il venv corrente e creane uno nuovo:
PowerShell:
# chiudi il venv attivo se necessario
deactivate
# rimuovi .venv (se dà Permission denied vedi sotto)
Remove-Item -Recurse -Force .\.venv

# crea e attiva il nuovo venv con il Python giusto
python -m venv .venv
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\.venv\Scripts\Activate.ps1

# installa i pacchetti
python -m pip install --upgrade pip
pip install flask flask-cors pandas numpy scikit-learn joblib

# avvia
python api_server.py

Se non riesci a rimuovere .venv per permessi (Permission denied)
# apri PowerShell come amministratore e riprova
Start-Process powershell -Verb runAs

# oppure prendi ownership e concedi permessi:
takeown /f .venv /r /d Y
icacls .venv /grant %USERNAME%:F /t
Remove-Item -Recurse -Force .\.venv

Comandi diagnostici utili (copia/incolla)
# verifica quale python viene usato
python -c "import sys; print(sys.executable)"
# verifica SSL
python -c "import ssl; print(getattr(ssl,'OPENSSL_VERSION','NO_SSL'))"

## Come risolvere l'errore "Not Found"
Se nel browser appare "Not Found" o "The requested URL was not found on the server":
- Verifica che il server Flask sia avviato (`python api_server.py`).
- Controlla che l'URL digitato sia corretto (esempio: `http://127.0.0.1:5000/api/preview` per vedere l'anteprima).
- Assicurati che la route richiesta esista nel file `api_server.py`.
- Se stai cercando di accedere a una pagina HTML (es: `/`), verifica che esista una route Flask che la gestisce oppure che il file sia nella cartella `templates` e Flask sia configurato per servirlo.
- Se usi file statici (`/static/...`), controlla che siano nella cartella `static` e che Flask sia configurato per servirli.

## Note rapide
- Apri http://127.0.0.1:5000/api/preview per verificare il preview (dopo aver avviato).
- Se l'attivazione del venv fallisce, controlla il percorso: usa `.\.venv\Scripts\Activate.ps1` in PowerShell o `.\.venv\Scripts\activate.bat` in CMD.
- Se vuoi, copia/incolla qui l'output degli errori e ti aiuto a risolverli.
