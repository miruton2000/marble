# marble

HTML5 Canvas（`CanvasRenderingContext2D` / `OffscreenCanvasRenderingContext2D`）を関数合成と宣言的なスタイル指定で扱うための軽量 TypeScript 描画ライブラリです。

## 特長

- **関数合成ベースの構成**: `Drawable` `(ctx) => void` と配置関数 `DrawObject` `(x, y) => Drawable` を組み合わせ、描画処理を部品化・再利用できます。
- **安全な状態管理**: `drawObject` や `fill` などは `ctx.save()` / `ctx.restore()` でラップされており、スタイルや座標変換が他の描画へ漏れません。
- **直感的なプリミティブとテキスト**: `rectangle`（角丸対応）、`ellipse`、`area`、`line`、`typography` を用意し、塗りつぶし・線・影・破線・フォント属性などを統一されたオプションオブジェクトで指定できます。
- **変換パイプライン**: `transform` により `rotate`、`scale`、`skew`、`translate` を右から左へ合成し、対象となる `Drawable` に適用できます。
- **マスキング対応**: `masking` により通常マスク（`default`）と反転マスク（`invert`）を扱えます。

## クイックスタート

```ts
import {
  clear,
  drawables,
  ellipse,
  fill,
  line,
  rectangle,
  rotate,
  scale,
  transform,
  translate,
  typography,
} from './marble';

const canvas = document.querySelector('canvas') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;

// 背景と角丸矩形・円・テキストの合成
const badge = drawables(
  rectangle(180, 72, 16)(120, 90)({
    fillStyle: '#2563eb',
    shadowColor: 'rgba(0, 0, 0, 0.25)',
    shadowBlur: 12,
    shadowOffsetY: 6,
  }),
  ellipse(14)(60, 90)({
    fillStyle: '#93c5fd',
  }),
  typography('marble')(120, 96)({
    fillStyle: '#ffffff',
    font: '600 20px sans-serif',
    textAlign: 'center',
    textBaseline: 'middle',
  })
);

// 変換の組み合わせ
const transformedBadge = transform(
  translate(40, 20),
  rotate(0.08),
  scale(1, 1)
)(badge)(0, 0);

const scene = drawables(
  clear,
  fill('#f8fafc'),
  transformedBadge,
  line(120, 0)(60, 180)({
    strokeStyle: '#64748b',
    lineWidth: 2,
    lineDash: [6, 4],
  })
);

scene(ctx);
```

## API リファレンス

### 基本型

- `Context2D`: `CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D`
- `Drawable`: `(ctx: Context2D) => void`
- `DrawObject`: `(x: number, y: number) => Drawable`

### Drawable API

- `drawables(...drawableList)`: 複数の `Drawable` を順番に実行する `Drawable` を返します。
- `drawSafe(unSafeDrawing)`: `ctx.save()` と `ctx.restore()` で囲んで描画を実行します。
- `drawObject(drawable)`: `(x, y)` で `ctx.translate(x, y)` してから `drawable` を描画する `DrawObject` を生成します。
- `makeShape(path)(style?)`: `Path2D` を塗りつぶし・線描画する `DrawObject` を生成します（`fillStyle` / `strokeStyle` が `'transparent'` の場合はスキップします）。
- `makeLine(path)(style?)`: `fillStyle: 'transparent'` を固定した線描画用 `DrawObject` を生成します。
- `typography(text)(style?)`: `(0, 0)` を基準にテキストを描画する `DrawObject` を生成します。
- `ellipse(rx, ry = rx)(style?)`: 中心 `(0, 0)` の楕円を描画する `DrawObject` を生成します。
- `area(w, h = w)(style?)`: 左上 `(0, 0)` 基準の長方形領域を描画する `DrawObject` を生成します。
- `rectangle(w, h = w, radii?)(style?)`: 中心 `(0, 0)` 基準の角丸対応長方形（`roundRect`）を描画する `DrawObject` を生成します。
- `line(lx, ly)(style?)`: `(0, 0)` から `(lx, ly)` への線分を描画する `DrawObject` を生成します。

### Transform API

- `transform(...transforms)(...drawableList)(x, y)`: 複数の変換関数を合成して `drawableList` に適用します。
- `rotate(angle)(...drawableList)(x, y)`: ラジアン単位で回転を適用します。
- `scale(scaleX, scaleY)(...drawableList)(x, y)`: X/Y 方向の拡大・縮小を適用します。
- `skew(skewX, skewY)(...drawableList)(x, y)`: せん断変形（`ctx.transform(1, skewX, skewY, 1, 0, 0)`）を適用します。
- `translate(x, y)(...drawableList)(ox, oy)`: 平行移動を適用します。

### Mask API

- `masking(drawMaskShape)(maskingOption = 'default')(clipCtx)(x, y)`:
  - `'default'`: `destination-in` を使用し、マスク形状と重なる部分を残します。
  - `'invert'`: `destination-out` を使用し、マスク形状と重なる部分を切り抜きます。

### Utility API

- `clear`: キャンバス全体（`0, 0, ctx.canvas.width, ctx.canvas.height`）をクリアします。
- `fill(fillStyle?)`: キャンバス全体を `fillStyle` で塗りつぶします。

## ライセンス

このプロジェクトのライセンスはリポジトリの `LICENSE` ファイルに従ってください。
