# MiLuNe Thumbnail

Turn a wide thumbnail into a circular icon in your browser. Compare the suggested crop with a center crop, adjust it by hand and save a transparent PNG. No dependencies, uploads or build step.

## 試してみる

[ZIP をダウンロード](https://github.com/takuha14/milune-thumbnail/archive/refs/heads/main.zip)して展開し、`index.html` をブラウザで開きます。

1. サンプルで「中央固定」と「切り取り結果」を比較します。
2. 「画像を選ぶ」で JPEG・PNG・WebP を読み込みます。画像は端末内で処理します。
3. クリック・ドラッグ・矢印キーで位置を、スライダーで倍率を調整し、256 × 256 の PNG を保存します。

MiLuNe で横長のサムネイルを丸く表示すると、中央の文字だけが残ることがありました。このツールは色合いや細部の変化から切り取り位置を提案します。顔や文字の認識は行いません。複数人の画像などでは手動で位置を調整してください。

## Browser example

Extract the ZIP and open `index.html` for the offline demo in Japanese. To use the library separately, copy `thumbnail.js` next to this HTML and provide your own `sample.jpg`.

```html
<canvas id="icon" width="256" height="256"></canvas>
<script src="thumbnail.js"></script>
<script>
  const image = new Image();
  image.onload = () => {
    const crop = MiLuNeThumbnail.suggest(image);
    MiLuNeThumbnail.draw(document.getElementById('icon'), image, crop);
  };
  image.src = 'sample.jpg';
</script>
```

Serve this example from the same origin as the image. For remote images, set `image.crossOrigin = 'anonymous'` before assigning the URL and ensure the server permits CORS. The offline demo reads selected files through local object URLs.

## API

- `suggest(image)` samples a loaded image or canvas at up to 128 pixels per side. It favors warm, textured regions and penalizes sharp contrast. A weak signal falls back to the largest centered square. Returns `{x, y, size, mode}` in original pixels with mode `detail` or `center`.
- `suggest(image, {x: 0.75, y: 0.4, size: 0.6})` uses a known focal point and returns mode `focus` without sampling pixels. Coordinates range from 0 to 1 across the image. Size is a fraction of the shorter side, defaulting to 1. The crop stays inside the image.
- `square(width, height, cx, cy, size)` clamps a manual selection to the image bounds and returns `{x, y, size}`.
- `draw(canvas, image, crop, round = true)` renders into a square canvas. Pass `false` for a square output.
- `analyze({width, height, data}, originalWidth, originalHeight)` accepts an RGBA sample grid with each side between 1 and 128 pixels. The original dimensions default to the grid dimensions. This function and `square` also work in Node.js via `require('./thumbnail.js')`.

## Development

Run `node --test` with Node.js 22 or newer. For crop issues, please include image dimensions, expected position and a reproducible example you have permission to share. Synthetic test cases are welcome.

[MIT License](LICENSE)
