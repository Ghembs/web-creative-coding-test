const canvasSketch = require('canvas-sketch');
const math = require("canvas-sketch-util/math");
const random = require("canvas-sketch-util/random");
const eases = require('eases');

const settings = {
  animate: true
};

let manager;
let audioContext, audioData, sourceNode, analyzeNode;
let minDb, maxDb;

const sketch = () => {
  const balls = 5;
  const numSlices = 9;
  const slice = Math.PI * 2 / numSlices;
  const radius = 200;
  const bins = [];
  const lineWidths = [];

  let lineWidth, bin, mapped;

  for (let i = 0; i < balls * numSlices; i++) {
    bin = random.rangeFloor(4, 64);
    if (Math.random() < 0.5) bin = 0;
    bins.push(bin);
  }

  for (let i = 0; i < balls; i++) {
    const t = i / (balls - 1);
    lineWidth = eases.quadIn(t) * 200 + 20;
    lineWidths.push(lineWidth);
  }

  return ({ context, width, height }) => {

    context.fillStyle = `rgba(0,0,0, 0.2)` //`rgba(238, 234, 224, 0.2)`;

    context.fillRect(0, 0, width, height);

    if (!audioContext || !audioData) return;
    analyzeNode.getFloatFrequencyData(audioData); //  getByteFrequencyData
    let cradius = radius;

    context.save();
    context.translate(width * 0.5, height * 0.5);
    for (let i = 0; i < balls; i++) {
      context.save();
      for (let j = 0; j < numSlices; j++) {
        context.rotate(slice);
        const path = new Path2D();
        context.lineWidth = lineWidths[i];

        bin = bins[i * numSlices + j];
        if (!bin) continue;

        mapped = math.mapRange(audioData[bin], minDb, maxDb, 0, 1, true);
        lineWidth = lineWidths[i] * mapped;
        if (lineWidth < 1) continue;

        context.lineWidth = lineWidth
        context.strokeStyle = "white"
        path.arc(0, 0, cradius + context.lineWidth * 0.5, 0, slice);
        context.stroke(path);
      }

      cradius += lineWidths[i];
      context.restore();
    }
    context.restore()
  };
};

const createAudio = async url => {
  audioContext = new AudioContext();
  sourceNode = audioContext.createBufferSource();
  const audioBuffer = await fetch(url)
      .then(res => res.arrayBuffer())
      .then(arrayBuffer => audioContext.decodeAudioData(arrayBuffer));

  sourceNode.buffer = audioBuffer;
  sourceNode.connect(audioContext.destination);
  sourceNode.start();
  manager.play();

  // sourceNode = audioContext.createMediaElementSource(audio);
  // sourceNode.connect(audioContext.destination);
  // //
  analyzeNode = audioContext.createAnalyser();
  analyzeNode.fftSize = 256;
  analyzeNode.smoothingTimeConstant = 0.9;
  sourceNode.connect(analyzeNode);

  minDb = analyzeNode.minDecibels;
  maxDb = analyzeNode.maxDecibels;
  // sourceNode.connect(analyzeNode);
  // //
  // console.log(analyzeNode);
  audioData = new Float32Array(analyzeNode.frequencyBinCount); // Uint8Array
  //
}

document.addEventListener('mouseup', () => {
  if (!audioContext) createAudio("audio/02 Bad Kingdom.flac");
  else {
    if (audioContext.state === "running") {
      audioContext.suspend();
      manager.pause();
    }
    else audioContext.resume();
    manager.play();
  }
})

const start = async () => {
  manager = await canvasSketch(sketch, settings);
  manager.pause();
}

start();

const normalizeData = filteredData => {
  const multiplier = Math.pow(Math.max(...filteredData), -1);
  return filteredData.map(n => n * multiplier);
}

function getAverage(data){
  let sum = 0;

  for(let i = 0; i < data.length; i++){
    sum += data[i];
  }

  return sum / data.length;
}

