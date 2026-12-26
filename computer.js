/* Fetches Oohwho's installer in packed parts, joins them, checks the result and saves it. Starts by itself on Windows. */
const get = document.querySelector('#get'), state = document.querySelector('#state'), bar = document.querySelector('#bar');
const windows = /Windows NT/.test(navigator.userAgent);
let ready = null;

function save() {
  const a = document.createElement('a');
  a.href = ready;
  a.download = 'Oohwho Setup.exe';
  a.click();
  state.textContent = 'Oohwho Setup.exe is in your downloads. Open it to carry on.';
  get.textContent = 'Save it again';
}
async function download() {
  if (ready) return save();
  get.disabled = true;
  bar.hidden = false;
  state.textContent = 'Downloading Oohwho for Windows.';
  try {
    const about = await (await fetch('https://oohwho.lpeck-18e.workers.dev/download/oohwho.json', { cache: 'no-cache' })).json();
    let got = 0;
    const packed = [];
    for (const part of about.parts) {
      const res = await fetch('https://oohwho.lpeck-18e.workers.dev/download/' + part);
      if (!res.ok) throw new Error('part');
      for await (const piece of pieces(res.body)) { packed.push(piece); got += piece.length; bar.value = Math.min(100, (got / about.packed) * 100); }
    }
    const whole = await new Response(new Blob(packed).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const sum = [...new Uint8Array(await crypto.subtle.digest('SHA-256', whole))].map((b) => b.toString(16).padStart(2, '0')).join('');
    if (sum !== about.sha256) throw new Error('sum');
    ready = URL.createObjectURL(new Blob([whole], { type: 'application/octet-stream' }));
    save();
  } catch {
    state.textContent = 'The download did not finish. Check your connection and try again.';
    get.textContent = 'Try again';
  }
  bar.hidden = true;
  get.disabled = false;
}
async function* pieces(body) {
  const reader = body.getReader();
  for (;;) { const { done, value } = await reader.read(); if (done) return; yield value; }
}

get.onclick = download;
if (windows) download();
else state.textContent = 'Open this page on your Windows computer. The download starts there by itself.';
