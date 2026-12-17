import { useFrame } from '@react-three/fiber'

/** 全シェーダーで共有する時刻（秒）。波・濡れ砂・風を同期させる */
export const uTime = { value: 0 }

/** 共有時刻を進めるだけのコンポーネント */
export const TimeDriver = () => {
  useFrame((state) => {
    uTime.value = state.clock.elapsedTime
  })
  return null
}

/** GLSL のノイズ関数群（地形・海・空で共用する文字列） */
export const GLSL_NOISE = /* glsl */ `
  float g_hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }
  float g_noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(g_hash(i), g_hash(i + vec2(1.0, 0.0)), u.x),
      mix(g_hash(i + vec2(0.0, 1.0)), g_hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }
  float g_fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * g_noise(p);
      p *= 2.03;
      a *= 0.5;
    }
    return v;
  }
`
