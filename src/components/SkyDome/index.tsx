import { useMemo } from 'react'
import { BackSide, ShaderMaterial, Vector3 } from 'three'
import { SUN_DIRECTION } from '../../constants'

/**
 * 写真ではなくシェーダーの空。
 * 天頂の青 → 地平線の淡青 → 海霧の白を 3 段でつなぎ、太陽のハローを足す。
 */
export const SkyDome = () => {
  const material = useMemo(
    () =>
      new ShaderMaterial({
        side: BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          uSunDir: { value: new Vector3(...SUN_DIRECTION).normalize() },
        },
        vertexShader: /* glsl */ `
          varying vec3 vDir;
          void main() {
            vDir = normalize(position);
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: /* glsl */ `
          varying vec3 vDir;
          uniform vec3 uSunDir;
          void main() {
            float h = clamp(vDir.y, -0.08, 1.0);
            vec3 zenith = vec3(0.13, 0.38, 0.78);
            vec3 mid = vec3(0.36, 0.62, 0.94);
            vec3 horizon = vec3(0.86, 0.94, 1.0);
            vec3 col = mix(horizon, mid, smoothstep(0.0, 0.18, h));
            col = mix(col, zenith, smoothstep(0.12, 0.65, h));
            // 海側（下方向）は霧の白へ溶かす
            col = mix(vec3(0.92, 0.96, 0.99), col, smoothstep(-0.08, 0.015, vDir.y));
            float sunAmt = max(dot(normalize(vDir), uSunDir), 0.0);
            col += vec3(1.0, 0.93, 0.78) * pow(sunAmt, 220.0) * 1.4;
            col += vec3(1.0, 0.95, 0.82) * pow(sunAmt, 10.0) * 0.16;
            gl_FragColor = vec4(col, 1.0);
          }
        `,
      }),
    [],
  )
  return (
    <mesh material={material} renderOrder={-10} frustumCulled={false}>
      <sphereGeometry args={[420, 40, 24]} />
    </mesh>
  )
}
