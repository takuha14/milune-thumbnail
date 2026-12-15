'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {analyze, square, suggest} = require('./thumbnail.js');

function grid(width=80, height=45) {
  return {width, height, data: new Uint8ClampedArray(width*height*4)};
}

for (const x of [16,64]) {
  test('prefers detail at x=' + x + ' over central contrast', () => {
    const frame = grid();
    for (let y=0; y<45; y++) {
      for (let i=0; i<80; i++) {
        const v = (i % 2)*255;
        const pixel = Math.hypot(i-x,y-18)<10
          ? [215, i%2 ? 170 : 135, 125, 255]
          : [v,v,v,255];
        frame.data.set(pixel, (80*y+i)*4);
      }
    }
    const crop = analyze(frame,960,540);
    assert.equal(crop.mode, 'detail');
    assert.ok(Math.abs(crop.x+crop.size/2-x*12)<36);
    assert.ok(crop.y>=0 && crop.y+crop.size<=540);
  });
}

test('flat color falls back to the largest centered square', () => {
  const img = grid();
  img.data.fill(255);
  assert.deepEqual(analyze(img,960,540),{x:210,y:0,size:540,mode:'center'});
});

test('ignores transparent detail', () => {
  const img = grid();
  for (let i=0; i<img.data.length; i+=4) img.data.set([200,i%8 ? 123 : 155,125,0],i);
  assert.equal(analyze(img).mode,'center');
});

test('panorama, portrait and single pixel bounds', () => {
  for (const [w,h] of [[128,1],[1,128],[1,1],[30,80]]) {
    const crop = analyze(grid(w,h));
    assert.equal(crop.size,Math.min(w,h));
    assert.ok(crop.x>=0 && crop.y>=0 && crop.x+crop.size<=w && crop.y+crop.size<=h);
  }
});

test('manual adjustments stay inside the image', () => {
  assert.deepEqual(square(500,400,-22,500,130),{x:0,y:270,size:130});
  assert.deepEqual(square(500,400,500,0,700),{x:100,y:0,size:400});
});

test('rejects oversized grids, incomplete data and unloaded images', () => {
  assert.throws(()=>analyze(grid(129,30)),RangeError);
  assert.throws(()=>analyze({...grid(), data:[]}),RangeError);
  assert.throws(()=>suggest({naturalWidth:0,naturalHeight:0}),RangeError);
});
