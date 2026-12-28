const canvasSketch = require('canvas-sketch');
const {shader} = require("canvas-sketch-util");
const {ColorInputParams} = require("tweakpane");
const {wrap} = require("canvas-sketch-util/math");

const settings = {
  animate: true,
  fps: 30,
};

// ============================= UTILITIES ===========================================
function degToRad(deg) {
  return deg * Math.PI / 180;
}

function getRandomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

const rgbToHsl = (r, g, b) => {
  r /= 255;
  g /= 255;
  b /= 255;
  const l = Math.max(r, g, b);
  const s = l - Math.min(r, g, b);
  const h = s
      ? l === r
          ? (g - b) / s
          : l === g
              ? 2 + (b - r) / s
              : 4 + (r - g) / s
      : 0;
  return [
    60 * h < 0 ? 60 * h + 360 : 60 * h,
    100 * (s ? (l <= 0.5 ? s / (2 * l - s) : s / (2 - (2 * l - s))) : 0),
    (100 * (2 * l - s)) / 2,
  ];
};

const hexToRgb = hex => {
  let alpha = false,
      h = hex.slice(hex.startsWith('#') ? 1 : 0);
  if (h.length === 3) h = [...h].map(x => x + x).join('');
  else if (h.length === 8) alpha = true;
  h = parseInt(h, 16);
  return (
      'rgb' +
      (alpha ? 'a' : '') +
      '(' +
      (h >>> (alpha ? 24 : 16)) +
      ', ' +
      ((h & (alpha ? 0x00ff0000 : 0x00ff00)) >>> (alpha ? 16 : 8)) +
      ', ' +
      ((h & (alpha ? 0x0000ff00 : 0x0000ff)) >>> (alpha ? 8 : 0)) +
      (alpha ? `, ${h & 0x000000ff}` : '') +
      ')'
  );
};

const rgbToHex = (r, g, b) =>
    ((r << 16) + (g << 8) + b).toString(16).padStart(6, '0');

function rgbToObj(rgb) {

  let colors = ["red", "green", "blue", "alpha"]

  let colorArr = rgb.slice(
      rgb.indexOf("(") + 1,
      rgb.indexOf(")")
  ).split(", ");

  let obj = new Object();

  colorArr.forEach((k, i) => {
    obj[colors[i]] = k
  })

  return obj;
}

function arrToRGB(arr) {
  return `rgba(${arr[0]}, ${arr[1]}, ${arr[2]}, ${arr[3] || 1})`
}

const hslToRgb = (h, s, l) => {
  s /= 100;
  l /= 100;
  const k = n => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = n =>
      l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [255 * f(0), 255 * f(8), 255 * f(4)];
};

const rgbToHsb = (r, g, b) => {
  r /= 255;
  g /= 255;
  b /= 255;
  const v = Math.max(r, g, b),
      n = v - Math.min(r, g, b);
  const h =
      n === 0 ? 0 : n && v === r ? (g - b) / n : v === g ? 2 + (b - r) / n : 4 + (r - g) / n;
  return [60 * (h < 0 ? h + 6 : h), v && (n / v) * 100, v * 100];
};

const hsbToRgb = (h, s, b) => {
  s /= 100;
  b /= 100;
  const k = (n) => (n + h / 60) % 6;
  const f = (n) => b * (1 - s * Math.max(0, Math.min(k(n), 4 - k(n), 1)));
  return [255 * f(5), 255 * f(3), 255 * f(1)];
};

const hslToHsb = (h, s, l) => {
  const b = l + (s / 100) * Math.min(l, 100 - l);
  s = b === 0 ? 0 : 2 * (1 - l / b) * 100;
  return [h, s, b];
};

const hsbToHsl = (h, s, b) => {
  const l = (b / 100) * (100 - s / 2);
  s = l === 0 || l === 1 ? 0 : ((b - l) / Math.min(l, 100 - l)) * 100;
  return [h, s, l];
};

// ====================================== APP =============================================
const sketch = ({ context, width, height }) => {
  let x, y, w, h;
  let num = getRandomInt(20, 40);
  const angle = degToRad(30);
  const rects = [];
  let strokeColor, fillColor, shadowColorStroke, shadowColorFill, blend;

  let rectColors = [
    riso_colors[getRandomInt(0, riso_colors.length-1)].hex,
    riso_colors[getRandomInt(0, riso_colors.length-1)].hex,
  ]

  let mask = {
    radius: width * 0.2,
    sides: 6,
    x: width * 0.5,
    y: height * 0.5,
  }

  let bgColor = riso_colors[getRandomInt(0, riso_colors.length-1)].hex;
  let maskOutline = riso_colors[getRandomInt(0, riso_colors.length-1)].hex;

  for (let i = 0; i < num; i++) {
    x = getRandomInt(0, width);
    y = getRandomInt(0, height);
    w = getRandomInt(400, width);
    h = getRandomInt(50, 200);

    strokeColor = rectColors[getRandomInt(0, rectColors.length-1)]//`rgba(${getRandomInt(0, 255)}, ${getRandomInt(0, 255)}, ${getRandomInt(0, 255)}, ${Math.random()})`;
    fillColor = rectColors[getRandomInt(0, rectColors.length-1)] //`rgba(${getRandomInt(0, 255)}, ${getRandomInt(0, 255)}, ${getRandomInt(0, 255)}, ${Math.random()})`;

    shadowColorStroke = hexToRgb(strokeColor);
    shadowColorStroke = rgbToObj(shadowColorStroke);
    shadowColorStroke = rgbToHsl(shadowColorStroke.red, shadowColorStroke.green, shadowColorStroke.blue);
    shadowColorStroke[2] -= 10;
    shadowColorStroke = hslToRgb(shadowColorStroke[0], shadowColorStroke[1], shadowColorStroke[2]);
    shadowColorStroke = arrToRGB(shadowColorStroke);
    shadowColorStroke[3] = 0.5;

    shadowColorFill = hexToRgb(fillColor);
    shadowColorFill = rgbToObj(shadowColorFill);
    shadowColorFill = rgbToHsl(shadowColorFill.red, shadowColorFill.green, shadowColorFill.blue);
    shadowColorFill[2] -= 10;
    shadowColorFill = hslToRgb(shadowColorFill[0], shadowColorFill[1], shadowColorFill[2]);
    shadowColorFill = arrToRGB(shadowColorFill);
    shadowColorFill[3] = 0.5;

    blend = Math.random() < 0.5 ? "overlay" : "source-over";
    rects.push(new SkewedRect(x, y, w, h, angle, strokeColor, fillColor, shadowColorStroke, shadowColorFill, blend)) //{x, y, w, h, strokeColor, fillColor, shadowColorStroke, shadowColorFill, blend});
  }


  return ({ context, width, height }) => {
    context.fillStyle = bgColor;
    context.fillRect(0, 0, width, height);

    context.save();
    context.translate(mask.x, mask.y);
    //drawPolygon({context, radius: mask.radius, sides: mask.sides});
    // clip funziona rispetto a un tracciato con beginpath, l'analogo con le parole è destination-atop
    //context.clip();

    rects.forEach((rect) => {
      rect.drawSkewedRect(context, mask);
      rect.update(width, height);
    })
    context.globalCompositeOperation = "destination-atop"
    context.font = "600px Impact";
    context.fillText("PORCODIO", -width/ 2, 200);
    context.fillStyle = bgColor;
    context.translate(-mask.x, -mask.y);
    context.fillRect(0, 0, width, height);
    context.globalCompositeOperation = 'source-over';
    context.restore();

    // draw outline with burn mode
    // context.save();
    // context.translate(mask.x, mask.y);
    // context.lineWidth = 20;
    //
    // drawPolygon({context, radius: mask.radius - context.lineWidth, sides: mask.sides});
    // context.globalCompositeOperation = 'color-burn';
    // context.strokeStyle = maskOutline;
    // context.stroke();

    context.restore();
  };
};

function drawPolygon({context, radius = 100, sides = 3}) {
  const slice = Math.PI * 2 / sides;

  context.beginPath();
  context.moveTo(0, -radius);

  for (let i = 1; i < sides; i++) {
    const theta = i * slice - Math.PI * 0.5;
    context.lineTo(Math.cos(theta) * radius, Math.sin(theta) * radius);
  }
  context.closePath();
}

class SkewedRect {
  constructor(x, y, width, height, angle, strokeColor, fillColor, shadowColorStroke, shadowColorFill, blend) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.angle = angle;
    this.strokeColor = strokeColor;
    this.fillColor = fillColor;
    this.shadowColorStroke = shadowColorStroke;
    this.shadowColorFill = shadowColorFill;
    this.blend = blend;
    this.rx = this.width * Math.cos(angle);
    this.ry = this.width * Math.sin(angle);
    this.speed = getRandomInt(0, 2);
  }

  drawSkewedRect (context, mask) {

    context.strokeStyle = this.strokeColor;
    context.fillStyle = this.fillColor;
    context.save();
    context.translate(-mask.x, -mask.y);
    context.translate(this.x, this.y);
    context.globalCompositeOperation = this.blend;

    context.translate(-this.rx * 0.5, -this.ry * 0.5);

    context.beginPath();
    context.moveTo(0, 0);
    context.lineTo(this.rx, this.ry);
    context.lineTo(this.rx, this.ry + this.height);
    context.lineTo(0, this.height);
    context.closePath();

    context.lineWidth = 12;
    // context.shadowOffsetX = 4;
    // context.shadowOffsetY = 4;
    // context.shadowColor = this.shadowColorStroke;
    context.stroke();
    context.globalCompositeOperation = 'source-over';
    context.lineWidth = 4;
    context.strokeStyle = `rgba(255, 255, 255, 0.2)`;
    context.stroke();
    context.globalCompositeOperation = this.blend;
    context.shadowColor = this.shadowColorFill;
    context.fill();
    context.restore();
  }

  update(width, height) {
    this.x += this.speed;
    this.y += this.speed / 2;

    this.wrap(width, height);
  }

  wrap (width, height) {
    if (this.x <= 0) this.x += width;
    if (this.y <= 0) this.y += height;

    if (this.x >= width) this.x = 0;
    if (this.y >= height) this.y = 0;
  }
}

function drawSkewedRect ({context, w = 600, h = 200, angle = -30}) {
  const rx = w * Math.cos(angle);
  const ry = w * Math.sin(angle);

  context.translate(-rx * 0.5, -ry * 0.5);

  context.beginPath();
  context.moveTo(0, 0);
  context.lineTo(rx, ry);
  context.lineTo(rx, ry + h);
  context.lineTo(0, h);
  context.closePath();
}

canvasSketch(sketch, settings);


const riso_colors = [
  {
    "name": "Black",
    "hex": "#000000",
    "pantone": "BLACK U"
  },
  {
    "name": "Burgundy",
    "hex": "#914e72",
    "pantone": "235 U",
    "zType": "S-4225"
  },
  {
    "name": "Blue",
    "hex": "#0078bf",
    "pantone": "3005 U",
    "zType": "S-4257"
  },
  {
    "name": "Green",
    "hex": "#00a95c",
    "pantone": "354 U",
    "zType": "S-4259"
  },
  {
    "name": "Medium Blue",
    "hex": "#3255a4",
    "pantone": "286 U",
    "zType": "S-4261"
  },
  {
    "name": "Bright Red",
    "hex": "#f15060",
    "pantone": "185 U",
    "zType": "S-4263"
  },
  {
    "name": "RisoFederal Blue",
    "hex": "#3d5588",
    "pantone": "288 U",
    "zType": "S-4265"
  },
  {
    "name": "Purple",
    "hex": "#765ba7",
    "pantone": "2685 U",
    "zType": "S-4267"
  },
  {
    "name": "Teal",
    "hex": "#00838a",
    "pantone": "321 U",
    "zType": "S-4269"
  },
  {
    "name": "Flat Gold",
    "hex": "#bb8b41",
    "pantone": "1245 U",
    "zType": "S-4271"
  },
  {
    "name": "Hunter Green",
    "hex": "#407060",
    "pantone": "342 U",
    "zType": "S-4273"
  },
  {
    "name": "Red",
    "hex": "#ff665e",
    "pantone": "WARM RED U",
    "zType": "S-4275"
  },
  {
    "name": "Brown",
    "hex": "#925f52",
    "pantone": "7526 U",
    "zType": "S-4277"
  },
  {
    "name": "Yellow",
    "hex": "#ffe800",
    "pantone": "YELLOW U",
    "zType": "S-4279"
  },
  {
    "name": "Marine Red",
    "hex": "#d2515e",
    "pantone": "186 U",
    "zType": "S-4281"
  },
  {
    "name": "Orange",
    "hex": "#ff6c2f",
    "pantone": "ORANGE 021 U",
    "zType": "S-4283"
  },
  {
    "name": "Fluorescent Pink",
    "hex": "#ff48b0",
    "pantone": "806 U",
    "zType": "S-4287"
  },
  {
    "name": "Light Gray",
    "hex": "#88898a",
    "pantone": "424 U",
    "zType": "S-4291"
  },
  {
    "name": "Metallic Gold",
    "hex": "#ac936e",
    "pantone": "872 U",
    "zType": " S-2772"
  },
  {
    "name": "Crimson",
    "hex": "#e45d50",
    "pantone": "485 U",
    "zType": "S-4285"
  },
  {
    "name": "Fluorescent Orange",
    "hex": "#ff7477",
    "pantone": "805 U",
    "zType": "S-4289"
  },
  {
    "name": "Cornflower",
    "hex": "#62a8e5",
    "pantone": "292 U",
    "zType": "S-4617"
  },
  {
    "name": "Sky Blue",
    "hex": "#4982cf",
    "pantone": "285U",
    "zType": "S-4618"
  },
  {
    "name": "Sea Blue",
    "hex": "#0074a2",
    "pantone": "307 U",
    "zType": "S-4619"
  },
  {
    "name": "Lake",
    "hex": "#235ba8",
    "pantone": "293 U",
    "zType": "S-4620"
  },
  {
    "name": "Indigo",
    "hex": "#484d7a",
    "pantone": "2758 U",
    "zType": "S-4621"
  },
  {
    "name": "Midnight",
    "hex": "#435060",
    "pantone": "296 U",
    "zType": "S-4622"
  },
  {
    "name": "Mist",
    "hex": "#d5e4c0",
    "pantone": "7485 U",
    "zType": "S-4623"
  },
  {
    "name": "Granite",
    "hex": "#a5aaa8",
    "pantone": "7538 U",
    "zType": "S-4624"
  },
  {
    "name": "Charcoal",
    "hex": "#70747c",
    "pantone": "7540 U",
    "zType": "S-4625"
  },
  {
    "name": "Smoky Teal",
    "hex": "#5f8289",
    "pantone": "5483 U",
    "zType": "S-4626"
  },
  {
    "name": "Steel",
    "hex": "#375e77",
    "pantone": "302 U",
    "zType": "S-4627"
  },
  {
    "name": "Slate",
    "hex": "#5e695e",
    "pantone": "5605 U",
    "zType": "S-4628"
  },
  {
    "name": "Turquoise",
    "hex": "#00aa93",
    "pantone": "3275 U",
    "zType": "S-4629"
  },
  {
    "name": "Emerald",
    "hex": "#19975d",
    "pantone": "355 U",
    "zType": "S-4630"
  },
  {
    "name": "Grass",
    "hex": "#397e58",
    "pantone": "356 U",
    "zType": "S-4631"
  },
  {
    "name": "Forest",
    "hex": "#516e5a",
    "pantone": "357 U",
    "zType": "S-4632"
  },
  {
    "name": "Spruce",
    "hex": "#4a635d",
    "pantone": "567 U",
    "zType": "S-4633"
  },
  {
    "name": "Moss",
    "hex": "#68724d",
    "pantone": "371 U",
    "zType": "S-4634"
  },
  {
    "name": "Sea Foam",
    "hex": "#62c2b1",
    "pantone": "570 U",
    "zType": "S-4635"
  },
  {
    "name": "Kelly Green",
    "hex": "#67b346",
    "pantone": " 368 U",
    "zType": "S-4636"
  },
  {
    "name": "Light Teal",
    "hex": "#009da5",
    "pantone": "320 U",
    "zType": "S-4637"
  },
  {
    "name": "Ivy",
    "hex": "#169b62",
    "pantone": "347 U",
    "zType": "S-4638"
  },
  {
    "name": "Pine",
    "hex": "#237e74",
    "pantone": "3295 U",
    "zType": "S-4639"
  },
  {
    "name": "Lagoon",
    "hex": "#2f6165",
    "pantone": "323 U",
    "zType": "S-4640"
  },
  {
    "name": "Violet",
    "hex": "#9d7ad2",
    "pantone": "265 U",
    "zType": "S-4641"
  },
  {
    "name": "Orchid",
    "hex": "#aa60bf",
    "pantone": "2592 U",
    "zType": "S-4642"
  },
  {
    "name": "Plum",
    "hex": "#845991",
    "pantone": "2603 U",
    "zType": "S-4644"
  },
  {
    "name": "Raisin",
    "hex": "#775d7a",
    "pantone": "519 U",
    "zType": "S-4645"
  },
  {
    "name": "Grape",
    "hex": "#6c5d80",
    "pantone": "2695 U",
    "zType": "S-4646"
  },
  {
    "name": "Scarlet",
    "hex": "#f65058",
    "pantone": "RED 032 U",
    "zType": "S-4647"
  },
  {
    "name": "Tomato",
    "hex": "#d2515e",
    "pantone": "186 U",
    "zType": "S-4648"
  },
  {
    "name": "Cranberry",
    "hex": "#d1517a",
    "pantone": "214 U",
    "zType": "S-4649"
  },
  {
    "name": "Maroon",
    "hex": "#9e4c6e",
    "pantone": "221 U",
    "zType": "S-4650"
  },
  {
    "name": "Raspberry Red",
    "hex": "#d1517a",
    "pantone": "214U",
    "zType": "S-4651"
  },
  {
    "name": "Brick",
    "hex": "#a75154",
    "pantone": "1807 U",
    "zType": "S-4652"
  },
  {
    "name": "Light Lime",
    "hex": "#e3ed55",
    "pantone": "387 U",
    "zType": "S-4653"
  },
  {
    "name": "Sunflower",
    "hex": "#ffb511",
    "pantone": "116 U",
    "zType": "S-4654"
  },
  {
    "name": "Melon",
    "hex": "#ffae3b",
    "pantone": "1235 U",
    "zType": "S-4655"
  },
  {
    "name": "Apricot",
    "hex": "#f6a04d",
    "pantone": "143 U",
    "zType": "S-4656"
  },
  {
    "name": "Paprika",
    "hex": "#ee7f4b",
    "pantone": "158 U",
    "zType": "S-4657"
  },
  {
    "name": "Pumpkin",
    "hex": "#ff6f4c",
    "pantone": "1655 U",
    "zType": "S-4658"
  },
  {
    "name": "Bright Olive Green",
    "hex": "#b49f29",
    "pantone": "103 U",
    "zType": "S-4659"
  },
  {
    "name": "Bright Gold",
    "hex": "#ba8032",
    "pantone": "131 U",
    "zType": "S-4660"
  },
  {
    "name": "Copper",
    "hex": "#bd6439",
    "pantone": "1525 U",
    "zType": "S-4661"
  },
  {
    "name": "Mahogany",
    "hex": "#8e595a",
    "pantone": "491 U",
    "zType": "S-4662"
  },
  {
    "name": "Bisque",
    "hex": "#f2cdcf",
    "pantone": "503 U",
    "zType": "S-4663"
  },
  {
    "name": "Bubble Gum",
    "hex": "#f984ca",
    "pantone": "231 U",
    "zType": "S-4664"
  },
  {
    "name": "Light Mauve",
    "hex": "#e6b5c9",
    "pantone": "7430 U",
    "zType": "S-4665"
  },
  {
    "name": "Dark Mauve",
    "hex": "#bd8ca6",
    "pantone": "687 U",
    "zType": "S-4666"
  },
  {
    "name": "Wine",
    "hex": "#914e72",
    "pantone": "235 U",
    "zType": "S-4674"
  },
  {
    "name": "Gray",
    "hex": "#928d88",
    "pantone": "403 U",
    "zType": "S-4693"
  },
  {
    "name": "White",
    "hex": "#ffffff",
    "zType": "S-4722 "
  },
  {
    "name": "Aqua",
    "hex": "#5ec8e5",
    "pantone": "637 U",
    "zType": "S-4917"
  },
  {
    "name": "Mint",
    "hex": "#82d8d5",
    "pantone": "324 U",
    "zType": "S-6316"
  },
  {
    "name": "Fluorescent Yellow",
    "hex": "#ffe900",
    "pantone": "803 U",
    "zType": "S-7761"
  },
  {
    "name": "Fluorescent Red",
    "hex": "#ff4c65",
    "pantone": "812 U",
    "zType": "S-7762"
  },
  {
    "name": "Fluorescent Green",
    "hex": "#44d62c",
    "pantone": "802 U",
    "zType": "S-7763"
  }
]