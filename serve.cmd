@echo off
cd /d "%~dp0"
echo SpeechEnhance denoiser test server
echo   A/B page : http://127.0.0.1:8160/denoise-test.html
echo   TTS page : http://127.0.0.1:8160/index.html
echo Press Ctrl+C to stop.
python -m http.server 8160
