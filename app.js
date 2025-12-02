const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');

const colorPicker = document.getElementById('color-picker');
const brushSize = document.getElementById('brush-size')
const toolSelector = document.getElementById('tool-selector');
const canvasColorInput = document.getElementById('canvas-color');
const undoBtn = document.getElementById('undo-btn');
const clearBtn = document.getElementById('clear-btn');
const saveBtn = document.getElementById('save-btn');

function fitCanvasToContainer() {
  const container = document.querySelector('.canvas-container');
  const rect = container.getBoundingClientRect();
  canvas.width = Math.floor(rect.width);
  canvas.height = Math.floor(rect.height);
}
fitCanvasToContainer();
window.addEventListener('resize', () => {
  const old = ctx.getImageData(0,0,canvas.width,canvas.height);
  fitCanvasToContainer();
  ctx.putImageData(old, 0, 0);
  drawAll();
});

let drawing = false;
let tool = toolSelector.value || 'pen';
let strokeColor = colorPicker.value || '#000000';
let lineWidth = brushSize.value || 5;
let bgColor = canvasColorInput.value || '#ffffff';
let shapes = [];
let currentPath = null;
let startX = 0, startY = 0;

canvas.style.background = bgColor;
ctx.lineJoin = 'round';
ctx.lineCap = 'round';

function setToolFromSelector() {
  tool = toolSelector.value;
  if (tool === 'eraser') {
    canvas.classList.add('eraser-active');
  } else {
    canvas.classList.remove('eraser-active');
  }
}
toolSelector.addEventListener('change', () => setToolFromSelector());

colorPicker.addEventListener('input', (e) => strokeColor = e.target.value);
brushSize.addEventListener('input', (e) => lineWidth = e.target.value);
canvasColorInput.addEventListener('input', (e) => {
  bgColor = e.target.value;
  canvas.style.background = bgColor;
  for (const s of shapes) {
    if(s.tooltype=="eraser")
      s.color=bgColor
  }
  drawAll();
});

undoBtn.addEventListener('click', () => {
  shapes.pop();
  drawAll();
});

clearBtn.addEventListener('click', () => {
  shapes = [];
  drawAll()
});

saveBtn.addEventListener('click', () => {
  const link = document.createElement('a');
  link.href = canvas.toDataURL('image/png');
  link.download = 'CanvasCraft.png';
  link.click();
});

canvas.addEventListener('mousedown', (e) => {
  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  drawing = true;
  startX = x; startY = y;

  if (tool === 'pen' || tool === 'eraser') {
    currentPath = { type: 'path', tooltype: tool||'pen', color: tool === 'eraser' ? bgColor : strokeColor, size: +lineWidth, points: [{x, y}] };
    shapes.push(currentPath);
  } else {
    // rectangle/line/circle: we create a preview object but only commit full coords on mouseup
    currentPath = { type: tool, x1: x, y1: y, x2: x, y2: y, color: strokeColor, size: +lineWidth };
  }
  drawAll(); // show initial dot/preview
});

canvas.addEventListener('mousemove', (e) => {
  if (!drawing) return;
  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;

  if (!currentPath) return;

  if (currentPath.type === 'path') {
    currentPath.points.push({x, y});
    drawLatestPathSegment(currentPath);
  } else {
    currentPath.x2 = x;
    currentPath.y2 = y;
    drawAll();
    drawPreviewShape(currentPath);
  }
});

canvas.addEventListener('mouseup', (e) => {
  if (!drawing) return;
  drawing = false;
  if (!currentPath) return;
  if (currentPath.type !== 'path') {
    shapes.push(currentPath);
  }
  currentPath = null;
  drawAll();
});

canvas.addEventListener('mouseleave', () => {
  if (drawing) {
    drawing = false;
    currentPath = null;
  }
});

function drawAll() {
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle = bgColor;
  ctx.fillRect(0,0,canvas.width,canvas.height);

  for (const s of shapes) {
    if (s.type === 'path') drawPath(s);
    else drawShape(s);
  }
}

function drawPath(path) {
  if (!path.points || path.points.length === 0) return;
  ctx.strokeStyle = path.color;
  ctx.lineWidth = path.size;
  ctx.beginPath();
  ctx.moveTo(path.points[0].x, path.points[0].y);
  for (let i = 1; i < path.points.length; i++) {
    const p = path.points[i];
    ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();
}

function drawLatestPathSegment(path) {
  const pts = path.points;
  const n = pts.length;
  if (n < 2) {
    ctx.beginPath();
    ctx.fillStyle = path.color;
    ctx.arc(pts[0].x, pts[0].y, path.size/2, 0, Math.PI*2);
    ctx.fill();
    return;
  }
  const a = pts[n-2], b = pts[n-1];
  ctx.strokeStyle = path.color;
  ctx.lineWidth = path.size;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
}

function drawShape(s) {
  ctx.strokeStyle = s.color;
  ctx.lineWidth = Math.max(1, s.size);
  if (s.type === 'line') {
    ctx.beginPath();
    ctx.moveTo(s.x1, s.y1);
    ctx.lineTo(s.x2, s.y2);
    ctx.stroke();
  } else if (s.type === 'rectangle') {
    const w = s.x2 - s.x1;
    const h = s.y2 - s.y1;
    ctx.strokeRect(s.x1, s.y1, w, h);
  } else if (s.type === 'circle') {
    const r = Math.hypot(s.x2 - s.x1, s.y2 - s.y1);
    ctx.beginPath();
    ctx.arc(s.x1, s.y1, r, 0, Math.PI*2);
    ctx.stroke();
  }
}

function drawPreviewShape(s) {
  ctx.save();
  ctx.setLineDash([6,6]);
  ctx.globalAlpha = 0.95;
  drawShape(s);
  ctx.restore();
}

// initialize ui values and redraw
strokeColor = colorPicker.value;
lineWidth = brushSize.value || 5;
bgColor = canvasColorInput.value;
setToolFromSelector();
drawAll();