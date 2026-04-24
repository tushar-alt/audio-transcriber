@echo off
title YTextension Server
echo ========================================
echo   YTextension - Transcription Server
echo ========================================
echo.

cd /d "%~dp0"

:: Check if portable Python exists
if not exist "python\python.exe" (
    echo [1/4] Downloading Python...
    powershell -Command "Invoke-WebRequest -Uri 'https://www.python.org/ftp/python/3.11.9/python-3.11.9-embed-amd64.zip' -OutFile 'python.zip'"
    powershell -Command "Expand-Archive -Path 'python.zip' -DestinationPath 'python' -Force"
    del python.zip
    echo import site >> python\python311._pth
    echo.
    echo [2/4] Installing pip...
    powershell -Command "Invoke-WebRequest -Uri 'https://bootstrap.pypa.io/get-pip.py' -OutFile 'get-pip.py'"
    python\python.exe get-pip.py
    del get-pip.py
    echo.
    echo [3/4] Installing packages...
    python\python.exe -m pip install vosk fastapi uvicorn python-multipart websockets
) else (
    echo [OK] Python ready
)

:: Check if ffmpeg exists
if not exist "ffmpeg.exe" (
    echo.
    echo [4/4] Downloading ffmpeg...
    powershell -Command "Invoke-WebRequest -Uri 'https://www.gyan.dev/ffmpeg/builds/ffmpeg-release-essentials.zip' -OutFile 'ffmpeg.zip'"
    powershell -Command "Expand-Archive -Path 'ffmpeg.zip' -DestinationPath 'ffmpeg_temp' -Force"
    for /d %%i in ("ffmpeg_temp\*") do (
        copy "%%i\bin\ffmpeg.exe" . >nul
        goto :ffmpeg_done
    )
    :ffmpeg_done
    rmdir /s /q ffmpeg_temp
    del ffmpeg.zip
) else (
    echo [OK] ffmpeg ready
)

:: Check if model exists
if not exist "models\vosk-model-small-en-us-0.15" (
    echo.
    echo Downloading speech model (~40MB)...
    powershell -Command "Invoke-WebRequest -Uri 'https://alphacephei.com/vosk/models/vosk-model-small-en-us-0.15.zip' -OutFile 'model.zip'"
    powershell -Command "Expand-Archive -Path 'model.zip' -DestinationPath 'models' -Force"
    del model.zip
) else (
    echo [OK] Model ready
)

echo.
echo ========================================
echo   Server running at http://localhost:2700
echo   Keep this window open!
echo ========================================
echo.

python\python.exe vosk-server.py

pause
