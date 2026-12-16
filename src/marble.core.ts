//#region Types
type CanvasDrawStyle = string | CanvasGradient | CanvasPattern;
type CanvasLineDash = Iterable<number> | number[];
type Radii = number | DOMPointInit | Iterable<number | DOMPointInit>;
type Context2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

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

type FillOptions = {
  fillStyle?: CanvasDrawStyle;
};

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

type LineStyle = StrokeOptions & GlobalOptions;
type ShapeStyle = LineStyle & FillOptions;
type TextStyle = ShapeStyle & TextOptions;

type Composer<T extends Function> = (...args: T[]) => T;

//#endregion

//#region Drawable API
export type Drawable = (ctx: Context2D) => void;
export type DrawObject = (x: number, y: number) => Drawable;

export const drawables: Composer<Drawable> = (...drawableList) => (
  (ctx) => drawableList.map(drawable => drawable(ctx))
);

export const drawSafe = (unSafeDrawing: Drawable): Drawable => (
  (ctx) => {
    ctx.save();
    unSafeDrawing(ctx);
    ctx.restore();
  }
);

export const drawObject = (drawable: Drawable): DrawObject => (
  (x, y) => drawSafe((ctx) => {
    ctx.translate(x, y);
    drawable(ctx);
  })
);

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

export const makeLine = (path: Path2D) => (style: LineStyle = {}) => (
  makeShape(path)({ ...style, fillStyle: 'transparent' })
);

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

export const ellipse = (rx: number, ry: number = rx) => {
  const p = new Path2D();
  p.ellipse(0, 0, rx, ry, 0, 0, 2 * Math.PI);
  return makeShape(p);
};

export const area = (w: number, h: number = w) => {
  const p = new Path2D();
  p.rect(0, 0, w, h);
  return makeShape(p);
};

export const rectangle = (w: number, h: number = w, radii?: Radii) => {
  const p = new Path2D();
  p.roundRect(-(w / 2), -(h / 2), w, h, radii);
  return makeShape(p);
};

export const line = (lx: number, ly: number) => {
  const p = new Path2D();
  p.moveTo(0, 0);
  p.lineTo(lx, ly);
  return makeLine(p);
};

//#endregion

//#region Mask API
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
type TransformApplyer = (...drawables: Drawable[]) => DrawObject;

export const transform: Composer<TransformApplyer> = (...transforms) => (
  (...drawableList) => drawObject(
    transforms.reduceRight((pv, cv) => cv(pv)(0, 0), drawables(...drawableList))
  )
);

export const rotate = (angle: number): TransformApplyer => (
  (...drawableList) => drawObject(
    drawables(
      (ctx) => ctx.rotate(angle),
      ...drawableList
    )
  )
);

export const scale = (scaleX: number, scaleY: number): TransformApplyer => (
  (...drawableList) => drawObject(
    drawables(
      (ctx) => ctx.scale(scaleX, scaleY),
      ...drawableList
    )
  )
);

export const skew = (skewX: number, skewY: number): TransformApplyer => (
  (...drawableList) => drawObject(
    drawables(
      (ctx) => ctx.transform(1, skewX, skewY, 1, 0, 0),
      ...drawableList
    )
  )
);

export const translate = (x: number, y: number): TransformApplyer => (
  (...drawableList) => drawObject(
    drawables(
      (ctx) => ctx.translate(x, y),
      ...drawableList
    )
  )
);

//#region Utility API
export const clear: Drawable = (ctx) => {
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
};

export const fill = (fillStyle?: CanvasDrawStyle): Drawable => (
  drawSafe((ctx) => {
    if (fillStyle) {
      ctx.fillStyle = fillStyle;
    }
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  })
);
