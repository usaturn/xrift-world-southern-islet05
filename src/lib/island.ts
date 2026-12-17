/**
 * 島の形を決める共通関数。
 * 地形・波打ち際・散布はすべてここから導き、要素同士を連動させる。
 */

/** 決定的な乱数（同じ島を毎回再現する） */
export const mulberry32 = (seed: number) => {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const hash2 = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return s - Math.floor(s)
}

const smooth = (t: number) => t * t * (3 - 2 * t)

/** 2D バリューノイズ */
export const noise2 = (x: number, y: number): number => {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  const xf = x - xi
  const yf = y - yi
  const a = hash2(xi, yi)
  const b = hash2(xi + 1, yi)
  const c = hash2(xi, yi + 1)
  const d = hash2(xi + 1, yi + 1)
  const u = smooth(xf)
  const v = smooth(yf)
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}

/** フラクタルノイズ（0..1 付近） */
export const fbm2 = (x: number, y: number, octaves = 4): number => {
  let value = 0
  let amp = 0.5
  let freq = 1
  for (let i = 0; i < octaves; i++) {
    value += amp * noise2(x * freq, y * freq)
    freq *= 2.03
    amp *= 0.5
  }
  return value
}

/** 海岸線の半径（角度で変化する） */
export const coastRadius = (angle: number): number => {
  const n =
    fbm2(Math.cos(angle) * 1.4 + 7.3, Math.sin(angle) * 1.4 + 2.9, 3) - 0.5
  return 25 + n * 7
}

/** 水面の高さ */
export const WATER_Y = 0

/**
 * 島の高さ。中心は緩やかな丘、海岸で滑らかに海底へ落ちる。
 * 乾いた砂浜・濡れた帯・浅瀬の境目はこの高さで決まる。
 */
export const islandHeight = (x: number, z: number): number => {
  const r = Math.hypot(x, z)
  const angle = Math.atan2(z, x)
  const coast = coastRadius(angle)
  const d = r / coast
  const dune = (fbm2(x * 0.16 + 3.1, z * 0.16 + 8.7, 4) - 0.5) * 0.5
  const micro = (fbm2(x * 0.9, z * 0.9, 3) - 0.5) * 0.06
  if (d < 1) {
    const t = 1 - d
    // 中心の丘（頂上は約 3.4m）から海岸の 0.18m へ
    const hill = 3.1 * Math.pow(t, 1.9) + 0.18
    // 砂丘のうねりは内陸だけに効かせる
    const inland = Math.min(1, Math.max(0, (0.92 - d) * 4))
    return hill + dune * inland + micro
  }
  // 海底：岸から緩やかに深くなる
  const depth = 0.18 - 3.4 * (d - 1) - 1.2 * Math.pow(d - 1, 2)
  return Math.max(depth + micro * 0.4, -5.2)
}

/** 傾斜の近似（配置物の向き決めに使う） */
export const islandNormalY = (x: number, z: number): number => {
  const e = 0.6
  const dx = islandHeight(x + e, z) - islandHeight(x - e, z)
  const dz = islandHeight(x, z + e) - islandHeight(x, z - e)
  const len = Math.hypot(dx, 2 * e, dz)
  return (2 * e) / len
}
