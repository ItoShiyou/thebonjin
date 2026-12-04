const $ = id => document.getElementById(id);
const color = BT.chips($('color'));
const view = BT.chips($('view'), showVideo);
const controls = [$('file'), $('sample'), $('density'), $('audio'), ...$('color').querySelectorAll('button')];
let file, worker, output, sourceUrl, outputUrl;
let loadingSample = false;

function showVideo(selected) {
  $('video').src = selected === 'output' ? outputUrl : sourceUrl;
}

function setError(message = '') {
  $('error').textContent = message;
  $('error').hidden = !message;
}

function clearResult() {
  if (outputUrl) URL.revokeObjectURL(outputUrl);
  output = outputUrl = undefined;
  $('result').hidden = $('view').hidden = true;
  if (sourceUrl) {
    view.set('source');
    showVideo('source');
  }
}

function choose(next) {
  if (worker || !next) return;
  if (!/\.mp4$/i.test(next.name) || !next.size || next.size > 150 * 1024 * 1024) {
    return setError('150 MiB以下のMP4を選んでください。');
  }
  setError();
  clearResult();
  if (sourceUrl) URL.revokeObjectURL(sourceUrl);
  file = next;
  sourceUrl = URL.createObjectURL(next);
  $('filename').textContent = next.name;
  $('empty').hidden = true;
  $('video').hidden = false;
  showVideo('source');
  $('convert').disabled = false;
  $('status').textContent = '';
}

function finish(message = '') {
  worker?.terminate();
  worker = undefined;
  controls.forEach(control => { control.disabled = false; });
  $('convert').disabled = !file;
  $('cancel').hidden = $('progress').hidden = true;
  $('status').textContent = message;
}

$('file').addEventListener('change', event => {
  choose(event.target.files[0]);
  event.target.value = '';
});
for (const name of ['dragenter', 'dragover', 'dragleave', 'drop']) {
  $('drop').addEventListener(name, event => {
    event.preventDefault();
    $('drop').classList.toggle('over', name === 'dragenter' || name === 'dragover');
    if (name === 'drop') choose(event.dataTransfer.files[0]);
  });
}
$('sample').addEventListener('click', async () => {
  if (loadingSample) return;
  loadingSample = true;
  try {
    const response = await fetch('./sample.mp4');
    if (!response.ok) throw new Error();
    choose(new File([await response.blob()], 'sample.mp4', {type: 'video/mp4'}));
  } catch {
    setError('見本を読み込めませんでした。');
  } finally {
    loadingSample = false;
  }
});
$('density').addEventListener('input', () => { $('count').value = $('density').value; });
$('convert').addEventListener('click', () => {
  if (!file || worker) return;
  if (!window.VideoEncoder || !window.VideoDecoder || !window.OffscreenCanvas) {
    return setError('このブラウザでは動画を変換できません。最新版のChromeまたはEdgeでお試しください。');
  }
  setError();
  clearResult();
  controls.forEach(control => { control.disabled = true; });
  $('convert').disabled = true;
  $('progress').hidden = $('cancel').hidden = false;
  $('progress').removeAttribute('value');
  $('status').textContent = '動画を読み込み中';
  worker = new Worker(new URL('./convert-worker.js', import.meta.url), {type: 'module'});
  worker.onmessage = ({data}) => {
    if (data.error) {
      finish();
      setError(data.error);
    } else if (data.buffer) {
      output = new Blob([data.buffer], {type: 'video/mp4'});
      outputUrl = URL.createObjectURL(output);
      $('result').hidden = $('view').hidden = false;
      view.set('output');
      showVideo('output');
      finish('変換できました。');
    } else {
      $('progress').value = data.percent;
      $('status').textContent = `動画を作成中　${data.percent}%`;
    }
  };
  worker.onerror = () => {
    finish();
    setError('変換を開始できませんでした。ページを開き直してお試しください。');
  };
  worker.postMessage({file, columns: Number($('density').value), color: color.value === 'color', audio: $('audio').checked});
});
$('cancel').addEventListener('click', () => finish('変換を中止しました。'));
const outputName = () => file.name.replace(/\.mp4$/i, '') + '-ascii.mp4';
$('save').addEventListener('click', () => { if (output) BT.save(output, outputName()); });
$('share').hidden = !BT.canShareFiles();
$('share').addEventListener('click', () => { if (output) BT.share(output, outputName(), '#BONJINTOOLS'); });
