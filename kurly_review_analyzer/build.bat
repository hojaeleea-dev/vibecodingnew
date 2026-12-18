@echo off
REM ReviewInsight.exe 다시 빌드 (결과: dist\ReviewInsight.exe)
cd /d %~dp0
python -m PyInstaller --noconfirm --clean --onefile --windowed ^
  --name ReviewInsight --icon app.ico ^
  --exclude-module tkinter --exclude-module PyQt5 --exclude-module PySide6 --exclude-module PySide2 ^
  --exclude-module IPython --exclude-module notebook --exclude-module scipy --exclude-module pytest ^
  main.py
pause
