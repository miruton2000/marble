import { drawables, fill, typography } from "./marble.core";

// --- 型定義 ---
type Vec2 = Readonly<{ x: number; y: number }>;
type Bounds = Readonly<{
  width: number;
  ascent: number;
  descent: number;
}>;
type State = Readonly<{
  pos: Vec2;
  vel: Vec2;
  color: string;
  pastTime: number;
}>;

// --- 定数・純粋ヘルパー ---
const FONT = "30px consolas";
const LABEL = "marble";

const pickRandomColor = (exclude?: string): string => {
  const COLORS = ["red", "green", "yellow", "blue", "magenta", "cyan"] as const;
  const candidates = exclude ? COLORS.filter((c) => c !== exclude) : COLORS;
  return candidates[Math.floor(Math.random() * candidates.length)];
};

const clamp = (val: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, val));

// 1フレーム分の純粋な状態遷移
const step = (
  state: State,
  now: number,
  canvasSize: Vec2,
  bounds: Bounds
): State => {
  // 初回フレームやタブ切り替え復帰時の極端なdtを防ぐ
  const dt = state.pastTime === 0 ? 0 : Math.min((now - state.pastTime) / 1000, 0.1);

  const nextX = state.pos.x + state.vel.x * dt;
  const nextY = state.pos.y + state.vel.y * dt;

  // xは左端基準、yはベースライン基準での可動範囲
  const minX = 0;
  const maxX = canvasSize.x - bounds.width;
  const minY = bounds.ascent;
  const maxY = canvasSize.y - bounds.descent;

  const hitX = nextX < minX || nextX > maxX;
  const hitY = nextY < minY || nextY > maxY;

  return {
    pos: {
      x: clamp(nextX, minX, maxX),
      y: clamp(nextY, minY, maxY),
    },
    vel: {
      x: hitX ? -state.vel.x : state.vel.x,
      y: hitY ? -state.vel.y : state.vel.y,
    },
    // 壁に当たった時だけ現在の色以外からランダムに選出（同じ色が連続して変わった感がないのを防ぐ）
    color: hitX || hitY ? pickRandomColor(state.color) : state.color,
    pastTime: now,
  };
};

// State -> Drawable への純粋な変換
const marbleText = typography(LABEL);

const renderScene = (state: State) =>
  drawables(
    fill("black"),
    marbleText({
      fillStyle: state.color,
      font: FONT,
      strokeStyle: "transparent",
    })(state.pos.x, state.pos.y)
  );

// --- 初期化・副作用（エントリポイント） ---
const init = () => {
  const app = document.querySelector<HTMLDivElement>("#app");
  if (!app) throw new Error("#app is not found.");
  app.innerHTML = `<canvas id="cvs-main" width="480" height="270"></canvas>`;

  const cvs = document.querySelector<HTMLCanvasElement>("#cvs-main");
  const ctx = cvs?.getContext("2d");
  if (!cvs || !ctx) throw new Error("Canvas or Context2D is not found.");

  // フォントを適用した状態で正確なテキスト寸法を一度だけ計測
  ctx.font = FONT;
  const metrics = ctx.measureText(LABEL);
  const bounds: Bounds = {
    width: metrics.width,
    ascent: metrics.actualBoundingBoxAscent,
    descent: metrics.actualBoundingBoxDescent,
  };

  const canvasSize: Vec2 = { x: cvs.width, y: cvs.height };

  const initialState: State = {
    pos: {
      x: (canvasSize.x - bounds.width) / 2,
      y: (canvasSize.y + bounds.ascent - bounds.descent) / 2,
    },
    vel: {
      x: Math.random() * 100 + 40,
      y: Math.random() * 100 + 40,
    },
    color: pickRandomColor(),
    pastTime: 0,
  };

  // 状態を引き回すアニメーションループ
  const loop = (state: State): FrameRequestCallback => (now) => {
    const nextState = step(state, now, canvasSize, bounds);
    renderScene(nextState)(ctx);
    requestAnimationFrame(loop(nextState));
  };

  requestAnimationFrame(loop(initialState));
};

init();
