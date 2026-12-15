'use strict';
const {suggest, draw, square} = MiLuNeThumbnail;
const el = id => document.getElementById(id);
const src = el('src'), zoom = el('zoom');
let image, crop, initial, version = 0;

function show(frame, mode) {
  crop = frame;
  const ctx = src.getContext('2d');
  const scale = src.width/image.width;
  ctx.clearRect(0,0,src.width,src.height);
  ctx.drawImage(image,0,0,src.width,src.height);
  ctx.beginPath();
  ctx.rect(0,0,src.width,src.height);
  ctx.moveTo((crop.x+crop.size)*scale,(crop.y+crop.size/2)*scale);
  ctx.arc((crop.x+crop.size/2)*scale,(crop.y+crop.size/2)*scale,crop.size*scale/2,0,2*Math.PI);
  ctx.fillStyle = '#09131999';
  ctx.fill('evenodd');
  ctx.strokeStyle = '#a2ffdf';
  ctx.lineWidth = 3;
  ctx.stroke();
  draw(el('result'), image, frame);
  el('mode').textContent = mode;
  el('factor').textContent = Number(zoom.value).toFixed(2)+'×';
}

function reset() {
  zoom.value = Math.min(image.width,image.height)/initial.size;
  show(initial, initial.mode === 'detail' ? '自動調整' : '中央に配置');
}
function load(img) {
  image = img;
  const ratio = Math.min(1200/image.width,800/image.height);
  src.width = Math.max(1,Math.round(image.width*ratio));
  src.height = Math.max(1,Math.round(image.height*ratio));
  src.style.width = 'min(100%, '+(51*image.width/image.height)+'vh)';
  el('dims').textContent = image.width+' × '+image.height;
  draw(el('center'),image,square(image.width,image.height,image.width/2,image.height/2,Math.min(image.width,image.height)));
  initial = suggest(image);
  reset();
}
function move(x,y) {
  show(square(image.width,image.height,x,y,Math.min(image.width,image.height)/Number(zoom.value)),'手動調整');
}
function point(e) {
  const rect = src.getBoundingClientRect();
  move((e.clientX-rect.left)*image.width/rect.width,(e.clientY-rect.top)*image.height/rect.height);
}
src.onpointerdown = e => { src.setPointerCapture(e.pointerId); point(e); };
src.onpointermove = e => { if(src.hasPointerCapture(e.pointerId)) point(e); };
src.onkeydown = e => {
  const delta = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
  if(!delta) return;
  e.preventDefault();
  const step = Math.max(1,Math.round(crop.size/30));
  move(crop.x+crop.size/2+delta[0]*step,crop.y+crop.size/2+delta[1]*step);
};
zoom.oninput = () => move(crop.x+crop.size/2,crop.y+crop.size/2);
el('save').onclick = () => { el('save').href = el('result').toDataURL(); };
el('reset').onclick = reset;
el('pick').onclick = () => el('file').click();
el('file').onchange = async e => {
  const file = e.target.files[0];
  if(!file) return;
  e.target.value = '';
  const current = ++version;
  const url = URL.createObjectURL(file);
  try {
    if(!['image/png','image/jpeg','image/webp'].includes(file.type)) throw Error();
    const img = new Image();
    img.src = url;
    await img.decode();
    if(current !== version) return;
    load(img);
    el('note').textContent = file.name;
  } catch {
    if(current === version) el('note').textContent = '読み込めませんでした。JPEG・PNG・WebPをお試しください。';
  } finally { URL.revokeObjectURL(url); }
};

function sample() {
  version++;
  const canvas = document.createElement('canvas');
  canvas.width=960; canvas.height=540;
  const c=canvas.getContext('2d');
  function disc(x,y,r,color) {
    c.fillStyle=color; c.beginPath(); c.arc(x,y,r,0,2*Math.PI); c.fill();
  }
  const ink='#242040', orange='#ff985f', cream='#ffdfbc';
  c.fillStyle='#5650bb'; c.fillRect(0,0,960,540);
  for(let i=0;i<80;i++) disc(i*73%960,i*i*41%540,2+i%4,'#aba9ff');
  c.save(); c.translate(52,220); c.rotate(-.09);
  c.fillStyle='#fffbe9'; c.font='900 152px Arial'; c.fillText('PLAY',0,0);
  c.fillStyle='#aeffcb'; c.fillText('LIVE!',0,150); c.restore();
  disc(734,282,216,'#9f9bfb');disc(734,514,183,ink);
  disc(735,233,172,ink);
  for (const x of [562,908]) disc(x,241,42,'#99ffdb');
  for (const x of [640,830]) {disc(x,145,61,orange);disc(x,145,38,'#873947');}
  disc(735,253,139,orange);
  for (const x of [680,790]) {
    disc(x,225,27,ink);disc(x+6,217,8,'#fff');
    disc(x,285,33,cream);
  }
  disc(735,302,62,cream);disc(735,279,21,ink);
  c.strokeStyle=ink; c.lineWidth=9; c.beginPath(); c.arc(735,295,27,.2,Math.PI-.2);c.stroke();
  c.fillStyle='#99ffdb'; c.font='bold 39px Arial'; c.fillText('ON AIR',665,475);
  load(canvas);
  el('note').textContent='サンプル画像 · JPEG・PNG・WebP 対応';
}
el('sample').onclick = sample;
sample();
