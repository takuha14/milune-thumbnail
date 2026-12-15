(function (root) {
  'use strict';

  // Coordinates refer to the original image, not the analysis canvas.
  function square(width, height, cx, cy, size) {
    const side = Math.max(1, Math.min(width, height, Math.round(size)));
    const offset = (c, limit) => Math.max(0, Math.min(limit - side, Math.round(c - side / 2)));
    return { x: offset(cx, width), y: offset(cy, height), size: side };
  }

  // The short side normally spans 45 samples. Bound work on panoramas.
  function analyze({width: w, height: h, data}, width = w, height = h) {
    if (![w, h, width, height].every(n => Number.isSafeInteger(n) && n > 0) ||
        w > 128 || h > 128 || data?.length !== w * h * 4) {
      throw new RangeError('Expected a 1–128 px RGBA grid and positive image dimensions');
    }
    const fallback = { ...square(width, height, width/2, height/2, Math.min(width, height)), mode: 'center' };
    if (Math.min(w, h) < 24) return fallback;
    const weights = new Float32Array(w*h);
    const details = new Uint8Array(w*h);
    const marks = new Uint8Array(w*h);
    for (let y = 1; y < h; y++) {
      for (let x = 1; x < w; x++) {
        const i = y*w+x, k = i*4;
        if (data[k+3] < 128) continue;
        const r = data[k], g = data[k+1], b = data[k+2];
        const horizontal = Math.abs(g - data[k-3]);
        const edge = Math.max(horizontal, Math.abs(g - data[k-4*w+1]));
        // Prefer textured midtones over flat areas and high-contrast outlines.
        // Light peach and pink regions also occur in illustrated portraits.
        const warm = r > 100 && r-g > 7 && r-g < 125 && r-b > 4 && Math.abs(g-b) < 85 && g > 68;
        const light = r > 165 && g > 125 && r-g >= 3 && r-g < 70 && r-b >= -6 && r-b < 90;
        const pale = r > 185 && Math.abs(r-g) < 16 && Math.abs(r-b) < 25 && b-g > 2;
        // Saturated gold captions can otherwise look like warm portrait detail.
        const gold = r > 170 && r-b > 100 && g-b > 55;
        const deepRed = r > 90 && g < 85 && r-g > 50 && b < 100;
        weights[i] = (light ? 1.1 : warm ? 1 : pale ? .28 : 0) + (edge > 14 && edge < 80 ? .15 : 0)
          - (edge > 110 ? .7 : 0) - (gold ? .45 : 0) - (deepRed ? 1.5 : 0);
        // Short dark features surrounded by lighter pixels above and below.
        if (y >= 3 && y+3 < h && data[k-12*w+3] >= 128 && data[k+12*w+3] >= 128 &&
            data[k-12*w+1] > g+35 && data[k+12*w+1] > g+35) marks[i] = 1;
        details[i] = horizontal > 20 ? 1 : 0;
      }
    }
    let best = 65, result = fallback;
    for (let y = 12; y <= h-12; y += 2) {
      for (let x = 12; x <= w-12; x += 2) {
        let score = 0, count = 0, upper = 0, left = 0, right = 0;
        for (let dy = -10; dy <= 10; dy++) {
          for (let dx = -10; dx <= 10; dx++) {
            const distance = dx*dx + dy*dy;
            if (distance > 100) continue;
            const i = (y+dy)*w+x+dx;
            score += weights[i] * (1 - distance/120) * (dy < 0 ? 1.15 : .85);
            if (dy >= -5 && dy <= -1 && Math.abs(dx) >= 2 && Math.abs(dx) <= 9) {
              if (dx < 0) left += marks[i];
              else right += marks[i];
            }
            count += details[i];
            if (dy < 0 && dy >= -6) upper += details[i];
          }
        }
        // Require detail on both sides before rewarding a paired feature.
        score += Math.min(left,right,7)*14 + Math.min(upper, 30) - Math.abs(y - h*.48)*2 - Math.abs(x - w/2)*.3;
        if (upper < 6 || count < 24 || score <= best) continue;
        best = score;
        result = { ...square(width, height, x*width/w, y*height/h, 35*Math.min(width/w,height/h)), mode:'detail' };
      }
    }
    return result;
  }

  function suggest(image, focus) {
    const width = image.naturalWidth ?? image.width;
    const height = image.naturalHeight ?? image.height;
    if (!width || !height) throw new RangeError('Load the image before calling suggest()');
    // Optional art direction in normalized coordinates survives image resizing.
    if (focus != null) {
      const {x, y, size = 1} = focus;
      if (![x, y, size].every(v => Number.isFinite(v) && v >= 0 && v <= 1) || size === 0) {
        throw new RangeError('Expected normalized focus coordinates and positive size');
      }
      return { ...square(width, height, x*width, y*height, size*Math.min(width,height)), mode: 'focus' };
    }
    const scale = Math.min(45/Math.min(width,height), 128/Math.max(width,height), 1);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(width*scale));
    canvas.height = Math.max(1, Math.round(height*scale));
    const ctx = canvas.getContext('2d');
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    return analyze(ctx.getImageData(0, 0, canvas.width, canvas.height), width, height);
  }

  function draw(canvas, image, {x,y,size}, round = true) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0,0,w,h);
    ctx.save();
    try {
      if (round) {
        ctx.beginPath();
        ctx.arc(w/2,h/2,Math.min(w,h)/2,0,Math.PI*2);
        ctx.clip();
      }
      ctx.drawImage(image,x,y,size,size,0,0,w,h);
    } finally { ctx.restore(); }
  }

  const api = { suggest, analyze, square, draw };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.MiLuNeThumbnail = api;
})(globalThis);
