//#region Types
/** キャンバス描画スタイル（色文字列、グラデーション、パターン）。 */
type CanvasDrawStyle = string | CanvasGradient | CanvasPattern;
/** 破線パターンの配列またはイテラブル（`ctx.setLineDash` に渡す線分・間隔の長さ）。 */
type CanvasLineDash = Iterable<number> | number[];
/** 角丸の半径指定（単一数値、`DOMPointInit`、または各角のイテラブル）。 */
type Radii = number | DOMPointInit | Iterable<number | DOMPointInit>;
/** 2D描画コンテキスト（通常キャンバスまたはオフスクリーンキャンバス）。 */
type Context2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

/**
 * 線の描画スタイルオプション。
 * Canvas 2D の線関連プロパティに加え、`lineDash` を指定できる。
 */
type StrokeOptions = {
  // API Options
  lineCap?: CanvasLineCap;
  lineDashOffset?: number;
  lineJoin?: CanvasLineJoin;
  lineWidth?: number;
  strokeStyle?: CanvasDrawStyle;

  // Original Options
  lineDash?: CanvasLineDash;
};

/** 塗りつぶしスタイルオプション。 */
type FillOptions = {
  fillStyle?: CanvasDrawStyle;
};

/**
 * テキスト描画スタイルオプション。
 * Canvas 2D のテキスト関連プロパティに加え、`maxWidth` を指定できる。
 */
type TextOptions = {
  // API Options
  font?: string;
  fontKerning?: CanvasFontKerning;
  fontStretch?: CanvasFontStretch;
  fontVariantCaps?: CanvasFontVariantCaps;
  letterSpacing?: string;
  miterLimit?: number;
  textAlign?: CanvasTextAlign;
  textBaseline?: CanvasTextBaseline;
  textRendering?: CanvasTextRendering;
  wordSpacing?: string;
  direction?: CanvasDirection;

  // Original Options
  maxWidth?: number;
};

/** 合成モード、アルファ、影、フィルターなどのグローバル描画オプション。 */
type GlobalOptions = {
  filter?: string;
  globalAlpha?: number;
  globalCompositeOperation?: GlobalCompositeOperation;
  imageSmoothingEnabled?: boolean;
  imageSmoothingQuality?: ImageSmoothingQuality;
  shadowBlur?: number;
  shadowColor?: string;
  shadowOffsetX?: number;
  shadowOffsetY?: number;
};

/** 線描画＋グローバルオプション。 */
type LineStyle = StrokeOptions & GlobalOptions;
/** 線＋グローバル＋塗りつぶしオプション。 */
type ShapeStyle = LineStyle & FillOptions;
/** 図形スタイル＋テキストオプション。 */
type TextStyle = ShapeStyle & TextOptions;

/** 同じ関数型 `T` を受け取り、合成した `T` を返す高階関数の型。 */
type Composer<T extends Function> = (...args: T[]) => T;

//#endregion

//#region Drawable API
/**
 * 2D描画コンテキストを受け取って描画を実行する関数型。
 */
export type Drawable = (ctx: Context2D) => void;

/**
 * 基準座標 `(x, y)` を指定して `Drawable` を生成する関数型。
 */
export type DrawObject = (x: number, y: number) => Drawable;

/**
 * 複数の `Drawable` を受け取り、引数の順に実行する `Drawable` に合成します。
 *
 * @param drawableList - 順番に実行する描画関数群
 * @returns 合成された `Drawable`
 */
export const drawables: Composer<Drawable> = (...drawableList) => (
  (ctx) => drawableList.map(drawable => drawable(ctx))
);

/**
 * `ctx.save()` と `ctx.restore()` で囲み、コンテキストの状態変更を局所化した `Drawable` を返します。
 *
 * @param unSafeDrawing - コンテキスト状態を書き換える可能性がある描画関数
 * @returns 状態が復元される安全な `Drawable`
 */
export const drawSafe = (unSafeDrawing: Drawable): Drawable => (
  (ctx) => {
    ctx.save();
    unSafeDrawing(ctx);
    ctx.restore();
  }
);

/**
 * `Drawable` を配置可能な `DrawObject` に変換します。
 * 生成された関数に `(x, y)` を渡すと、その座標へ原点を平行移動してから描画します。
 *
 * @param drawable - 配置したい描画関数
 * @returns 座標指定で `Drawable` を返す `DrawObject`
 */
export const drawObject = (drawable: Drawable): DrawObject => (
  (x, y) => drawSafe((ctx) => {
    ctx.translate(x, y);
    drawable(ctx);
  })
);

/**
 * `Path2D` から塗りつぶし・線描画を行う図形生成関数（スタイルを受け取り `DrawObject` を返す）を作ります。
 * `fillStyle` または `strokeStyle` が `'transparent'` の場合は該当する描画をスキップします。
 *
 * @param path - 描画対象の `Path2D`
 * @returns スタイルを受け取り `DrawObject` を返す関数
 */
export const makeShape = (path: Path2D) => (style: ShapeStyle = {}) => (
  drawObject((ctx) => {
    const {lineDash, ...ctxProps} = style;

    Object.assign(ctx, ctxProps);
    if (lineDash) {
      ctx.setLineDash(lineDash);
    }

    if (ctx.fillStyle !== 'transparent') {
      ctx.fill(path);
    }

    if (ctx.strokeStyle !== 'transparent') {
      ctx.stroke(path);
    }
  })
);

/**
 * `Path2D` を線描画専用（`fillStyle: 'transparent'` 固定）の図形生成関数に変換します。
 *
 * @param path - 描画対象の `Path2D`
 * @returns 線スタイルを受け取り `DrawObject` を返す関数
 */
export const makeLine = (path: Path2D) => (style: LineStyle = {}) => (
  makeShape(path)({ ...style, fillStyle: 'transparent' })
);

/**
 * 現在の原点 `(0, 0)` を基準にテキストを描画する `DrawObject` 生成関数を作ります。
 * `fillStyle` または `strokeStyle` が `'transparent'` の場合は該当するテキスト描画をスキップします。
 *
 * @param text - 描画する文字列
 * @returns テキストスタイルを受け取り `DrawObject` を返す関数
 */
export const typography = (text: string) => (style: TextStyle = {}) => (
  drawObject((ctx) => {
    const {lineDash, maxWidth, ...ctxProps} = style;

    Object.assign(ctx, ctxProps);
    if (lineDash) {
      ctx.setLineDash(lineDash);
    }

    if (ctx.fillStyle !== 'transparent') {
      ctx.fillText(text, 0, 0, maxWidth);
    }

    if (ctx.strokeStyle !== 'transparent') {
      ctx.strokeText(text, 0, 0, maxWidth);
    }
  })
);

/**
 * 中心 `(0, 0)` の楕円（`ry` 省略時は真円）を描画する `DrawObject` 生成関数を作ります。
 *
 * @param rx - X方向の半径
 * @param ry - Y方向の半径（省略時は `rx` と同じ）
 * @returns スタイルを受け取り `DrawObject` を返す関数
 */
export const ellipse = (rx: number, ry: number = rx) => {
  const p = new Path2D();
  p.ellipse(0, 0, rx, ry, 0, 0, 2 * Math.PI);
  return makeShape(p);
};

/**
 * 左上 `(0, 0)` を基準とした矩形領域を描画する `DrawObject` 生成関数を作ります。
 *
 * @param w - 幅
 * @param h - 高さ（省略時は `w` と同じ）
 * @returns スタイルを受け取り `DrawObject` を返す関数
 */
export const area = (w: number, h: number = w) => {
  const p = new Path2D();
  p.rect(0, 0, w, h);
  return makeShape(p);
};

/**
 * 中心 `(0, 0)` を基準とした角丸対応の矩形を描画する `DrawObject` 生成関数を作ります。
 *
 * @param w - 幅
 * @param h - 高さ（省略時は `w` と同じ）
 * @param radii - 角丸の半径指定
 * @returns スタイルを受け取り `DrawObject` を返す関数
 */
export const rectangle = (w: number, h: number = w, radii?: Radii) => {
  const p = new Path2D();
  p.roundRect(-(w / 2), -(h / 2), w, h, radii);
  return makeShape(p);
};

/**
 * 始点 `(0, 0)` から `(lx, ly)` までの線分を描画する `DrawObject` 生成関数を作ります。
 *
 * @param lx - 終点のX相対座標
 * @param ly - 終点のY相対座標
 * @returns 線スタイルを受け取り `DrawObject` を返す関数
 */
export const line = (lx: number, ly: number) => {
  const p = new Path2D();
  p.moveTo(0, 0);
  p.lineTo(lx, ly);
  return makeLine(p);
};

//#endregion

//#region Mask API
/**
 * マスク形状を描画した別コンテキスト（`clipCtx`）を用いて、描画対象をクリッピング/反転クリッピングする関数を返します。
 *
 * @param drawMaskShape - マスク形状を描画する `Drawable`
 * @returns マスク方式（`'default'` は内側を残す `destination-in`、`'invert'` は外側を残す `destination-out`）を受け取る関数
 * @throws {Error} `maskingOption` が `'default'` でも `'invert'` でもない場合
 */
export const masking = (drawMaskShape: Drawable) => (maskingOption: 'default' | 'invert' = 'default') => (
  (clipCtx: Context2D) => drawObject((ctx) => {
    drawSafe(drawMaskShape)(clipCtx);

    if (maskingOption === 'default') {
      ctx.globalCompositeOperation = 'destination-in';
    } else if (maskingOption === 'invert') {
      ctx.globalCompositeOperation = 'destination-out';
    } else {
      throw Error(`invalid masking option: ${maskingOption}`);
    }

    ctx.drawImage(clipCtx.canvas, 0, 0);
  })
);

//#endregion

//#region Transform API
/**
 * 複数の `Drawable` にアフィン変換を適用し、`DrawObject` を返す関数の型。
 */
type TransformApplyer = (...drawables: Drawable[]) => DrawObject;

/**
 * 複数の `TransformApplyer` を右から左へ合成し、対象 `Drawable` 群へ適用する `TransformApplyer` を返します。
 *
 * @param transforms - 合成する変換関数群（`reduceRight` で順次適用）
 * @returns 描画対象群を受け取り `DrawObject` を返す `TransformApplyer`
 */
export const transform: Composer<TransformApplyer> = (...transforms) => (
  (...drawableList) => drawObject(
    transforms.reduceRight((pv, cv) => cv(pv)(0, 0), drawables(...drawableList))
  )
);

/**
 * 対象の `Drawable` 群を回転変換して配置可能にする `TransformApplyer` を返します。
 *
 * @param angle - 回転角（ラジアン）
 * @returns 描画対象群を受け取り `DrawObject` を返す `TransformApplyer`
 */
export const rotate = (angle: number): TransformApplyer => (
  (...drawableList) => drawObject(
    drawables(
      (ctx) => ctx.rotate(angle),
      ...drawableList
    )
  )
);

/**
 * 対象の `Drawable` 群を拡縮変換して配置可能にする `TransformApplyer` を返します。
 *
 * @param scaleX - X方向の拡大・縮小率
 * @param scaleY - Y方向の拡大・縮小率
 * @returns 描画対象群を受け取り `DrawObject` を返す `TransformApplyer`
 */
export const scale = (scaleX: number, scaleY: number): TransformApplyer => (
  (...drawableList) => drawObject(
    drawables(
      (ctx) => ctx.scale(scaleX, scaleY),
      ...drawableList
    )
  )
);

/**
 * 対象の `Drawable` 群をせん断（スキュー）変換して配置可能にする `TransformApplyer` を返します。
 * `ctx.transform(1, skewX, skewY, 1, 0, 0)` を適用します。
 *
 * @param skewX - X方向せん断係数
 * @param skewY - Y方向せん断係数
 * @returns 描画対象群を受け取り `DrawObject` を返す `TransformApplyer`
 */
export const skew = (skewX: number, skewY: number): TransformApplyer => (
  (...drawableList) => drawObject(
    drawables(
      (ctx) => ctx.transform(1, skewX, skewY, 1, 0, 0),
      ...drawableList
    )
  )
);

/**
 * 対象の `Drawable` 群を平行移動して配置可能にする `TransformApplyer` を返します。
 *
 * @param x - X方向の移動量
 * @param y - Y方向の移動量
 * @returns 描画対象群を受け取り `DrawObject` を返す `TransformApplyer`
 */
export const translate = (x: number, y: number): TransformApplyer => (
  (...drawableList) => drawObject(
    drawables(
      (ctx) => ctx.translate(x, y),
      ...drawableList
    )
  )
);

//#region Utility API
/**
 * キャンバス全体をクリア（透明化）する `Drawable`。
 *
 * @param ctx - 対象となる描画コンテキスト
 */
export const clear: Drawable = (ctx) => {
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
};

/**
 * キャンバス全体を指定スタイル（省略時は現在の `fillStyle`）で塗りつぶす `Drawable` を返します。
 *
 * @param fillStyle - 塗りつぶしスタイル（指定時のみ一時的に適用）
 * @returns キャンバス全体を塗りつぶす `Drawable`
 */
export const fill = (fillStyle?: CanvasDrawStyle): Drawable => (
  drawSafe((ctx) => {
    if (fillStyle) {
      ctx.fillStyle = fillStyle;
    }
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  })
);
