const SERVER_URL = 'ws://localhost:2700';
let ws = null;
let isCapturing = false;
let captureStream = null;
let audioContext = null;
let transcript = [];
let startTime = null;
let audioBuffer = [];
let sendInterval = null;

const startBtn = document.getElementById('startBtn');
const stopBtn = document.getElementById('stopBtn');
const statusBar = document.getElementById('statusBar');
const pulse = document.getElementById('pulse');
const statusText = document.getElementById('statusText');
const transcriptContent = document.getElementById('transcriptContent');
const copyBtn = document.getElementById('copyBtn');
const saveBtn = document.getElementById('saveBtn');
const clearBtn = document.getElementById('clearBtn');

function formatTime(ms) {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

// Check server status
async function checkServer() {
  try {
    const res = await fetch('http://localhost:2700/health');
    const data = await res.json();
    if (data.status === 'online') {
      statusText.textContent = 'Server connected - Ready';
      startBtn.disabled = false;
      return true;
    }
  } catch (e) {
    statusText.textContent = 'Server offline - Run START.bat';
    startBtn.disabled = true;
  }
  return false;
}

checkServer();
setInterval(checkServer, 5000);

// Connect WebSocket
function connectWebSocket() {
  return new Promise((resolve, reject) => {
    ws = new WebSocket(SERVER_URL);
    
    ws.onopen = () => {
      console.log('WebSocket connected');
      resolve();
    };
    
    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.text && data.text.trim()) {
        addTranscript(data.text.trim());
      }
    };
    
    ws.onerror = (err) => {
      console.error('WebSocket error:', err);
      reject(err);
    };
    
    ws.onclose = () => {
      if (isCapturing) {
        statusText.textContent = 'Server disconnected';
        stopCapture();
      }
    };
  });
}

// Start recording
startBtn.addEventListener('click', async () => {
  const serverOnline = await checkServer();
  if (!serverOnline) {
    alert('Please start the server first!\n\nDouble-click START.bat');
    return;
  }

  try {
    // Connect WebSocket first
    await connectWebSocket();
    
    // Request screen/tab share with audio
    captureStream = await navigator.mediaDevices.getDisplayMedia({
      video: true,
      audio: true
    });

    const audioTrack = captureStream.getAudioTracks()[0];
    if (!audioTrack) {
      alert('No audio track found. Make sure to check "Share tab audio" when selecting.');
      return;
    }

    // Create audio-only stream
    const audioStream = new MediaStream([audioTrack]);

    // Setup audio processing
    audioContext = new AudioContext({ sampleRate: 16000 });
    const source = audioContext.createMediaStreamSource(audioStream);
    const processor = audioContext.createScriptProcessor(4096, 1, 1);

    processor.onaudioprocess = (e) => {
      if (!isCapturing) return;
      const inputData = e.inputBuffer.getChannelData(0);
      audioBuffer.push(...inputData);
    };

    source.connect(processor);
    processor.connect(audioContext.destination);

    // Send audio every 100ms (small chunks)
    sendInterval = setInterval(() => {
      if (!isCapturing || !ws || ws.readyState !== WebSocket.OPEN || audioBuffer.length === 0) return;

      // Convert to Int16 and send
      const pcmData = new Int16Array(audioBuffer.length);
      for (let i = 0; i < audioBuffer.length; i++) {
        pcmData[i] = Math.max(-32768, Math.min(32767, audioBuffer[i] * 32768));
      }
      
      // Send as binary
      ws.send(pcmData.buffer);
      
      // Clear buffer
      audioBuffer = [];
    }, 100);

    // Handle stop sharing
    captureStream.getVideoTracks()[0].onended = () => {
      stopCapture();
    };

    // Update UI
    isCapturing = true;
    startTime = Date.now();
    startBtn.style.display = 'none';
    stopBtn.style.display = 'inline-block';
    statusBar.classList.add('recording');
    pulse.classList.add('recording');
    statusText.textContent = '🔴 Recording - Transcribing live...';

    if (transcript.length === 0) {
      transcriptContent.innerHTML = '';
    }

  } catch (e) {
    console.error('Capture failed:', e);
    if (e.name !== 'NotAllowedError') {
      alert('Failed to capture: ' + e.message);
    }
  }
});

function addTranscript(text) {
  // Avoid duplicates
  const lastEntry = transcript[transcript.length - 1];
  if (lastEntry && lastEntry.text === text) return;
  
  const time = formatTime(Date.now() - startTime);
  transcript.push({ time, text });

  const entry = document.createElement('div');
  entry.style.marginBottom = '12px';
  entry.innerHTML = `<span class="time">[${time}]</span> ${escapeHtml(text)}`;
  
  if (transcriptContent.querySelector('.transcript-placeholder')) {
    transcriptContent.innerHTML = '';
  }
  
  transcriptContent.appendChild(entry);
  transcriptContent.scrollTop = transcriptContent.scrollHeight;
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function stopCapture() {
  isCapturing = false;

  if (sendInterval) {
    clearInterval(sendInterval);
    sendInterval = null;
  }

  if (ws) {
    ws.close();
    ws = null;
  }

  if (captureStream) {
    captureStream.getTracks().forEach(t => t.stop());
    captureStream = null;
  }

  if (audioContext) {
    audioContext.close();
    audioContext = null;
  }

  startBtn.style.display = 'inline-block';
  stopBtn.style.display = 'none';
  statusBar.classList.remove('recording');
  pulse.classList.remove('recording');
  statusText.textContent = 'Stopped - Ready to record again';
  checkServer();
}

stopBtn.addEventListener('click', stopCapture);

// Copy all
copyBtn.addEventListener('click', () => {
  const text = transcript.map(e => `[${e.time}] ${e.text}`).join('\n');
  if (!text) return;
  
  navigator.clipboard.writeText(text).then(() => {
    const original = copyBtn.textContent;
    copyBtn.textContent = '✓ Copied!';
    setTimeout(() => copyBtn.textContent = original, 2000);
  });
});

// Save
saveBtn.addEventListener('click', () => {
  const text = transcript.map(e => `[${e.time}] ${e.text}`).join('\n');
  if (!text) return;

  const blob = new Blob([text], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `transcript-${new Date().toISOString().slice(0,10)}.txt`;
  a.click();
  URL.revokeObjectURL(url);
});

// Clear
clearBtn.addEventListener('click', () => {
  transcript = [];
  transcriptContent.innerHTML = `
    <div class="transcript-placeholder">
      Click "Start Recording" and select a tab with audio to begin...
    </div>
  `;
});

statusText.textContent = 'Ready - Click Start to begin';
