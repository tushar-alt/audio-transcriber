document.getElementById('startBtn').addEventListener('click', function() {
  chrome.tabs.create({ url: 'transcribe.html' });
  window.close();
});
