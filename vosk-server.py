"""
YTextension Transcription Server - WebSocket Version
=====================================================

This server provides real-time audio transcription using the Vosk offline
speech recognition engine. It accepts audio data via WebSocket connections
and returns transcribed text in real-time.

Features:
- 100% offline processing (no cloud required)
- WebSocket-based for low-latency streaming
- Automatic model download on first run
- Supports multiple concurrent clients

Usage:
    python vosk-server.py

The server will start on ws://localhost:2700

Dependencies:
    pip install vosk websockets

Author: tushar-alt
License: MIT
"""

import os
import sys
import json
import zipfile
import tempfile
import wave
import asyncio
import websockets
from pathlib import Path

try:
    from vosk import Model, KaldiRecognizer
except ImportError:
    print("\nVosk not installed! Run START.bat first.")
    sys.exit(1)

# ── Configuration ─────────────────────────────────────────────────────────────
# Model settings - using the small English model for fast download and processing
MODEL_DIR = Path(__file__).parent / "models"           # Local model storage directory
MODEL_NAME = "vosk-model-small-en-us-0.15"             # Model folder name
MODEL_URL = "https://alphacephei.com/vosk/models/vosk-model-small-en-us-0.15.zip"  # Download URL
sample_rate = 16000                                     # Audio sample rate (16kHz)

# ── Global State ──────────────────────────────────────────────────────────────
model = None                    # Vosk model instance (loaded on startup)
audio_buffers = {}              # Per-client audio accumulation buffers

async def setup_model():
    """Download and load the Vosk model."""
    global model
    
    model_path = MODEL_DIR / MODEL_NAME
    
    if not model_path.exists():
        print("First-time setup: Downloading speech model...")
        MODEL_DIR.mkdir(exist_ok=True)
        zip_path = MODEL_DIR / f"{MODEL_NAME}.zip"
        
        try:
            import urllib.request
            urllib.request.urlretrieve(MODEL_URL, zip_path)
            with zipfile.ZipFile(zip_path, 'r') as zf:
                zf.extractall(MODEL_DIR)
            zip_path.unlink()
            print("Model downloaded!")
        except Exception as e:
            print(f"Download failed: {e}")
            sys.exit(1)
    
    print("Loading Vosk model...")
    model = Model(str(model_path))
    print("Model loaded!")

async def transcribe_audio(websocket, path):
    """Handle WebSocket connection for continuous transcription."""
    client_id = id(websocket)
    recognizer = KaldiRecognizer(model, sample_rate)
    
    print(f"Client {client_id} connected")
    
    try:
        async for message in websocket:
            # Convert bytes to audio
            if isinstance(message, bytes):
                # Process raw PCM audio (Int16)
                # Accumulate and process in larger chunks (2 seconds)
                if client_id not in audio_buffers:
                    audio_buffers[client_id] = b''
                
                audio_buffers[client_id] += message
                
                # Process when we have ~2 seconds of audio (64000 bytes at 16kHz stereo, 32000 mono)
                if len(audio_buffers[client_id]) >= 64000:
                    # Write to temp WAV file
                    with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as temp:
                        with wave.open(temp.name, 'wb') as wav_file:
                            wav_file.setnchannels(1)
                            wav_file.setsampwidth(2)  # 16-bit
                            wav_file.setframerate(sample_rate)
                            wav_file.writeframes(audio_buffers[client_id])
                        
                        # Transcribe
                        wf = wave.open(temp.name, 'rb')
                        while True:
                            data = wf.readframes(4000)
                            if len(data) == 0:
                                break
                            if recognizer.AcceptWaveform(data):
                                result = json.loads(recognizer.Result())
                                if result.get('text'):
                                    await websocket.send(json.dumps({
                                        'text': result['text'],
                                        'partial': False
                                    }))
                        
                        # Get partial results
                        partial = json.loads(recognizer.PartialResult())
                        if partial.get('partial'):
                            await websocket.send(json.dumps({
                                'text': partial['partial'],
                                'partial': True
                            }))
                        
                        wf.close()
                        os.unlink(temp.name)
                    
                    # Keep last 0.5 seconds for overlap (16000 bytes)
                    audio_buffers[client_id] = audio_buffers[client_id][-16000:]
    
    except websockets.exceptions.ConnectionClosed:
        print(f"Client {client_id} disconnected")
    finally:
        # Final transcription
        final = json.loads(recognizer.FinalResult())
        if final.get('text') and websocket.open:
            await websocket.send(json.dumps({
                'text': final['text'],
                'partial': False
            }))
        
        if client_id in audio_buffers:
            del audio_buffers[client_id]

async def health_check(websocket, path):
    """Simple WebSocket health check."""
    await websocket.send(json.dumps({
        'status': 'online',
        'model_loaded': model is not None,
        'mode': '100% offline'
    }))

async def main():
    await setup_model()
    
    print("\n" + "=" * 60)
    print("  YTextension Transcription Server")
    print("=" * 60)
    print(f"WebSocket: ws://localhost:2700")
    print(f"Health: ws://localhost:2700/health")
    print("=" * 60)
    
    async def handler(websocket, path):
        if path == '/health':
            await health_check(websocket, path)
        else:
            await transcribe_audio(websocket, path)
    
    async with websockets.serve(handler, "0.0.0.0", 2700):
        await asyncio.Future()  # Run forever

if __name__ == "__main__":
    asyncio.run(main())
