import { BlobSource, BufferTarget, Conversion, Input, MP4, Mp4OutputFormat, Output, QUALITY_HIGH }
  from './vendor/mediabunny.min.js';

const cellWidth = 8;
const cellHeight = 12;
const atlasLength = 95 * cellWidth * cellHeight;
const level = Array.from({length: 256}, (_, value) => Math.round(value * 15 / 255));

function createRenderer(columns, rows, color, glyphs) {
  const sampleWidth = columns * 2;
  const sampleHeight = rows * 2;
  const reader = new OffscreenCanvas(sampleWidth, sampleHeight).getContext('2d', {willReadFrequently: true});
  const canvas = new OffscreenCanvas(columns * cellWidth, rows * cellHeight);
  const ctx = canvas.getContext('2d', {alpha: false});
  const output = ctx.createImageData(canvas.width, canvas.height);
  output.data.fill(255);
  const tone = color
    ? (data, i) => level[Math.max(data[i], data[i + 1], data[i + 2])]
    : (data, i) => level[Math.round(.299 * data[i] + .587 * data[i + 1] + .114 * data[i + 2])];

  function draw(sample) {
    sample.draw(reader, 0, 0, sampleWidth, sampleHeight);
    const {data} = reader.getImageData(0, 0, sampleWidth, sampleHeight);
    const stride = sampleWidth * 4;
    for (let y = 0; y < rows; y++) for (let x = 0; x < columns; x++) {
      const a = (2 * y * sampleWidth + 2 * x) * 4;
      const b = a + 4, c = a + stride, d = c + 4;
      const index = (tone(data, a) << 12) | (tone(data, b) << 8) | (tone(data, c) << 4) | tone(data, d);
      const glyph = glyphs[atlasLength + index] * cellWidth * cellHeight;
      let red = 1, green = 1, blue = 1;
      if (color) {
        const sum = channel => data[a + channel] + data[b + channel] + data[c + channel] + data[d + channel];
        const redSum = sum(0), greenSum = sum(1), blueSum = sum(2);
        const max = Math.max(redSum, greenSum, blueSum, 1);
        red = redSum / max; green = greenSum / max; blue = blueSum / max;
      }
      for (let dy = 0; dy < cellHeight; dy++) {
        let pixel = ((y * cellHeight + dy) * canvas.width + x * cellWidth) * 4;
        for (let dx = 0; dx < cellWidth; dx++, pixel += 4) {
          const ink = glyphs[glyph + dy * cellWidth + dx];
          output.data[pixel] = ink * red;
          output.data[pixel + 1] = ink * green;
          output.data[pixel + 2] = ink * blue;
        }
      }
    }
    ctx.putImageData(output, 0, 0);
    return canvas;
  }
  return {canvas, draw};
}

class InputError extends Error {}

async function convert({file, columns, color, audio}, acceleration, glyphs) {
  const input = new Input({source: new BlobSource(file), formats: [MP4]});
  let conversion;
  try {
    const video = await input.getPrimaryVideoTrack();
    if (!video) throw new InputError('MP4に映像が見つかりませんでした。');
    const duration = await input.computeDuration();
    if (!(duration > 0 && duration <= 300)) throw new InputError('5分以内のMP4を選んでください。');
    const sound = audio ? await input.getPrimaryAudioTrack() : null;
    const ratio = (await video.getDisplayWidth()) / (await video.getDisplayHeight());
    const rows = Math.max(1, Math.min(180, Math.round(columns * cellWidth / cellHeight / ratio)));
    const {canvas, draw} = createRenderer(columns, rows, color, glyphs);
    const target = new BufferTarget();
    const output = new Output({format: new Mp4OutputFormat(), target});
    conversion = await Conversion.init({
      input, output,
      video: track => track.id === video.id ? {
        codec: 'avc', quality: QUALITY_HIGH, hardwareAcceleration: acceleration,
        allowTransformationMetadata: false,
        processedWidth: canvas.width, processedHeight: canvas.height, process: draw,
      } : {discard: true},
      audio: track => ({discard: track.id !== sound?.id}),
      showWarnings: false,
    });
    const rejectedAudio = sound && conversion.discardedTracks.some(entry => entry.track.id === sound.id);
    if (rejectedAudio) throw new InputError('この音声形式は保存できません。「元の音声を残す」を外してお試しください。');
    if (!conversion.isValid) throw new Error('MP4 encoding unavailable');
    let previous = -1;
    conversion.onProgress = value => {
      const percent = Math.min(99, Math.round(value * 100));
      if (previous !== percent) postMessage({percent});
      previous = percent;
    };
    await conversion.execute();
    return target.buffer;
  } finally {
    if (conversion && ['running', 'idle'].includes(conversion.state)) await conversion.cancel();
    input.dispose();
  }
}

self.onmessage = async ({data}) => {
  try {
    const response = await fetch('./glyphs.bin');
    if (!response.ok) throw new Error('Glyph data unavailable');
    const glyphs = new Uint8Array(await response.arrayBuffer());
    if (glyphs.length !== atlasLength + 65536) throw new Error('Incorrect glyph data');
    let buffer;
    try {
      buffer = await convert(data, 'prefer-hardware', glyphs);
    } catch (error) {
      if (error instanceof InputError) throw error;
      postMessage({percent: 0});
      buffer = await convert(data, 'prefer-software', glyphs);
    }
    postMessage({buffer}, [buffer]);
  } catch (error) {
    console.error(error);
    postMessage({error: error instanceof InputError ? error.message
      : '変換できませんでした。別のMP4で試すか、最新版のChromeまたはEdgeで開いてください。'});
  }
};
