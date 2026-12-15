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

for (const center of [20,60]) {
  test('keeps paired features in frame beside a dark red graphic at x=' + (80-center), () => {
    const img = grid();
    for (let y=0; y<45; y++) {
      for (let x=0; x<80; x++) {
        const dx = Math.abs(x-center);
        let pixel = [27,30,59,255];
        if (dx < 15 && y >= 4 && y < 36) {
          pixel = [237, x%2 ? 170 : 200, 186, 255];
          if (dx >= 4 && dx <= 9 && y >= 18 && y <= 20) pixel = [39,23,47,255];
        } else if (Math.abs(x-(80-center))<16) {
          pixel = [153,x%2 ? 46 : 76,55,255];
        }
        img.data.set(pixel, (y*80+x)*4);
      }
    }
    const crop = analyze(img);
    assert.equal(crop.mode,'detail');
    assert.ok(crop.x <= center-10 && crop.x+crop.size >= center+10);
    assert.ok(crop.y <= 10 && crop.y+crop.size >= 32);
  });
}

test('a focus point scales across resolutions and clamps to the edge', () => {
  for (const scale of [1, 2]) {
    assert.deepEqual(suggest({width:320*scale,height:180*scale}, {x:.95,y:.5,size:.5}),
      {x:230*scale,y:45*scale,size:90*scale,mode:'focus'});
  }
  assert.throws(()=>suggest({width:320,height:180},{x:0,y:0,size:0}),RangeError);
  assert.throws(()=>suggest({width:320,height:180},{x:NaN,y:0}),RangeError);
});

test('gold lettering does not outweigh textured peach detail', () => {
  const img = grid();
  for (let y=7; y<38; y++) {
    for (let x=4; x<76; x++) {
      const pixel = x<40 ? [224,x%2 ? 135 : 159,78,255] : [224,x%2 ? 135 : 159,140,255];
      img.data.set(pixel,(80*y+x)*4);
    }
  }
  const crop = analyze(img);
  assert.ok(crop.x + crop.size/2 > 45);
});
