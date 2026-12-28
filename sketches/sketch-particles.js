const canvasSketch = require('canvas-sketch');
const random = require("canvas-sketch-util/random");
const math = require("canvas-sketch-util/math");
const eases = require("eases");
const colormap = require("colormap");
const interpolate = require("color-interpolate")
const {mapRange} = require("canvas-sketch-util/math");

const settings = {
  dimensions: [ 128, 128 ],
  animate: true,
};

const particles = [];

const colors = colormap({
  colormap: 'viridis',
  nshades: 20
})
let elCanvas, cursor, imgA, imgB;

const sketch = ({ width, height, canvas }) => {
  let x, y, ix, iy, idx, r, g, b, alfa, colA, colB, colMap, particle, radius;

  const imgACanvas = document.createElement("canvas");
  const imgAContext = imgACanvas.getContext("2d");

  imgACanvas.width = imgA.width;
  imgACanvas.height = imgA.height;

  const imgBCanvas = document.createElement("canvas");
  const imgBContext = imgBCanvas.getContext("2d");

  imgBContext.width = imgB.width;
  imgBContext.height = imgB.height;

  imgAContext.drawImage(imgA, 0, 0)
  imgBContext.drawImage(imgB, 0, 0)

  elCanvas = canvas;
  cursor = new Vector(9999, 9999);
  const imgAData = imgAContext.getImageData(0, 0, imgA.width, imgA.height).data;
  const imgBData = imgBContext.getImageData(0, 0, imgB.width, imgB.height).data;

  const numCircles = 30;
  let dotRadius = 1;
  const gapCircle = 0;
  const gapDots = 0;
  let cirRadius = 0;
  const fitRadius = dotRadius;

  canvas.addEventListener('mousedown', onMouseDown)

  for (let i = 0; i < numCircles; i++) {
    const numFit = i ? Math.floor(2 * Math.PI * cirRadius / (fitRadius * 2 + gapDots)) : 1;
    const fitSlice = Math.PI * 2 / numFit;
    for (let j = 0; j < numFit; j++) {
      const theta = fitSlice * j;

      x = Math.cos(theta) * cirRadius;
      y = Math.sin(theta) * cirRadius;
      //x += width * 0.5;
      //y += height * 0.5;

      ix = Math.floor((x / 128) * imgA.width) + imgA.width / 2;
      iy = Math.floor((y / 128) * imgA.height) + imgA.height / 2;
      idx = ((iy * imgA.height) + ix) * 4;

      r = imgAData[idx];
      g = imgAData[idx + 1];
      b = imgAData[idx + 2];
      alfa = imgAData[idx + 3];
      colA = `rgb(${r}, ${g}, ${b})`;

      const rb = imgBData[idx];
      const gb = imgBData[idx + 1];
      const bb = imgBData[idx + 2];
      const alfab = imgBData[idx + 3];
      colB = `rgb(${rb}, ${gb}, ${bb})`;

      colMap = interpolate([colA, colB]);

      radius = math.mapRange(r, 0, 255, 1, 2);

      particle = new Particle(x + width/ 2, y + height / 2, radius,
          random.range(height / 10, height / 5), random.range(0.02, 0.03), random.range(0.002, 0.006),
          random.range(0.9, 0.97),1, colMap);
      particles.push(particle);
    }

    cirRadius += fitRadius * 2 + gapCircle;
    dotRadius = (1 - eases.quadOut( i / numCircles)) * fitRadius;
  }

  return ({ context, width, height }) => {
    context.fillStyle = 'black';
    context.fillRect(0, 0, width, height);

    //context.drawImage(imgACanvas, 0, 0);

    particles.sort((a, b) => a.scale - b.scale);

    particles.forEach((particle) => {
      particle.update();
      particle.draw(context);
    })
  };
};

async function start () {
  imgA = await loadImage("pics/ricca.jpeg");
  imgB = await loadImage("pics/me.jpeg");
  canvasSketch(sketch, settings);
}

start();

function onMouseDown(e) {
  window.addEventListener("mousemove", onMouseMove);
  window.addEventListener("mouseup", onMouseUp);

  onMouseMove(e);
}

function onMouseMove(e) {
  const x = (e.offsetX / elCanvas.offsetWidth) * elCanvas.width;
  const y = (e.offsetY / elCanvas.offsetHeight) * elCanvas.height;

  cursor.x = x;
  cursor.y = y;
}

function onMouseUp() {
  window.removeEventListener("mousemove", onMouseMove);
  window.removeEventListener("mouseup", onMouseUp);

  cursor.x = 9999;
  cursor.y = 9999;
}

async function loadImage(url){
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject();
    img.src = url;
  })
}

class Vector {
  constructor(x, y) {
    this.x = x;
    this.y = y;
  }

  distance (vec) {
    let dx = this.x - vec.x;
    let dy = this.y - vec.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  sum (vec) {
    this.x += vec.x;
    this.y += vec.y;
  }
}

class Particle {
  constructor(x, y, radius = 10, minDist = 100, push = 0.02,
              pull = 0.004, drag = 0.95, scale = 1, color = colors[0]) {
    this.pos = new Vector(x, y);
    this.acc = new Vector(0, 0);
    this.vel = new Vector(0, 0);
    this.iPos = new Vector(x, y);
    this.radius = radius;
    this.minDist = minDist;
    this.push = push;
    this.drag = drag;
    this.pull = pull;
    this.scale = scale;
    this.colorMap = color;
    this.color = this.colorMap(0);
  }

  update() {
    // pull force
    this.acc.x = (this.iPos.x - this.pos.x) * this.pull;
    this.acc.y = (this.iPos.y - this.pos.y) * this.pull;
    let dist = this.pos.distance(this.iPos);

    this.scale = math.mapRange(dist, 0, 200, 1, 5);
    //this.color = colors[Math.floor(math.mapRange(dist, 0, 200, 0,
    //    colors.length - 1, true))]
    this.color = this.colorMap(math.mapRange(dist, 0, 200, 0, 1, true))

    // push force
    dist = this.pos.distance(cursor);
    if (dist < this.minDist) {
      const distDelta = this.minDist - dist;
      this.acc.x += (this.pos.x - cursor.x) / dist * distDelta * this.push;
      this.acc.y += (this.pos.y - cursor.y) / dist * distDelta * this.push;
    }

    this.vel.sum(this.acc);
    this.vel.x *= this.drag;
    this.vel.y *= this.drag;
    this.pos.sum(this.vel);
  }

  draw (context) {
    context.save();
    context.translate(this.pos.x, this.pos.y);
    context.fillStyle = this.color;

    context.beginPath();
    context.arc(0, 0, this.radius * this.scale, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }
}