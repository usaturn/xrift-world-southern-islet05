/** 太陽の方向（正規化前のベクトル）。空・海・照明で共有する */
export const SUN_DIRECTION: [number, number, number] = [-38, 52, -30]

export const SUN_POSITION: [number, number, number] = [-38, 52, -30]

export const COLORS = {
  fog: '#cfe8f5',
  sun: '#fff1d6',
  skyLight: '#bcd9f2',
  sandBounce: '#e8d9b0',
} as const

export const WORLD_CONFIG = {
  /** 歩行できる範囲の目安（中心からの距離） */
  walkRadius: 31,
} as const
