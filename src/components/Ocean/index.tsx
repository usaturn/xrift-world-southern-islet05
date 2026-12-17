import { useMemo } from 'react'
import { MeshStandardMaterial, PlaneGeometry } from 'three'
import { GLSL_NOISE, uTime } from '../../lib/shared'

/**
 * 海。波の重ね合わせで頂点を上下させ、岸に近いほど浅瀬色にする。
 * 泡は地形側の濡れ砂と同じ時刻位相で寄せては返す。
 * 照明と霧は標準マテリアルに任せ、色と泡だけを差し込む。
 */
export const Ocean = () => {
  const geometry = useMemo(() => {
    const geo = new PlaneGeometry(840, 840, 150, 150)
    geo.rotateX(-Math.PI / 2)
    return geo
  }, [])

  const material = useMemo(() => {
    const mat = new MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.14,
      metalness: 0.05,
      transparent: true,
      opacity: 0.92,
    })
    mat.customProgramCacheKey = () => 'ocean-v2'
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = uTime as never
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          '#include <common>\nuniform float uTime;\nvarying vec3 vWp;',
        )
        .replace(
          '#include <beginnormal_vertex>',
          /* glsl */ `
          #include <beginnormal_vertex>
          {
            vec2 p = position.xz;
            float t = uTime;
            float dhx = 0.0;
            float dhz = 0.0;
            dhx += 0.14 * 0.449 * cos(0.449 * dot(normalize(vec2(1.0, 0.35)), p) - 0.9 * t) * normalize(vec2(1.0, 0.35)).x;
            dhx += 0.09 * 0.785 * cos(0.785 * dot(normalize(vec2(-0.6, 1.0)), p) - 1.25 * t) * normalize(vec2(-0.6, 1.0)).x;
            dhz += 0.14 * 0.449 * cos(0.449 * dot(normalize(vec2(1.0, 0.35)), p) - 0.9 * t) * normalize(vec2(1.0, 0.35)).y;
            dhz += 0.09 * 0.785 * cos(0.785 * dot(normalize(vec2(-0.6, 1.0)), p) - 1.25 * t) * normalize(vec2(-0.6, 1.0)).y;
            objectNormal = normalize(vec3(-dhx * 6.0, 1.0, -dhz * 6.0));
          }
          `,
        )
        .replace(
          '#include <begin_vertex>',
          /* glsl */ `
          #include <begin_vertex>
          {
            vec2 p = position.xz;
            float t = uTime;
            transformed.y += 0.14 * sin(0.449 * dot(normalize(vec2(1.0, 0.35)), p) - 0.9 * t);
            transformed.y += 0.09 * sin(0.785 * dot(normalize(vec2(-0.6, 1.0)), p) - 1.25 * t);
            transformed.y += 0.05 * sin(1.496 * dot(normalize(vec2(0.8, -0.7)), p) - 1.7 * t);
            vWp = transformed;
          }
          `,
        )
      shader.fragmentShader = (GLSL_NOISE + 'uniform float uTime;\nvarying vec3 vWp;\n' + shader.fragmentShader).replace(
        '#include <color_fragment>',
        /* glsl */ `
        #include <color_fragment>
        {
          float r = length(vWp.xz);
          float ang = atan(vWp.z, vWp.x);
          float coast = 25.0 + (g_fbm(vec2(cos(ang), sin(ang)) * 1.4 + vec2(7.3, 2.9)) - 0.5) * 7.0;
          float shallow = 1.0 - smoothstep(coast * 0.55, coast + 26.0, r);
          vec3 shallowCol = vec3(0.16, 0.62, 0.60);
          vec3 deepCol = vec3(0.02, 0.30, 0.52);
          vec3 col = mix(deepCol, shallowCol, shallow);
          float swash = 0.5 + 0.5 * sin(uTime * 0.75 - 0.6);
          float shoreDist = coast - r;
          float foamZone = smoothstep(2.8, 0.2, abs(shoreDist - (swash * 1.7 - 0.4)));
          float lace = g_fbm(vWp.xz * 2.6 + vec2(uTime * 0.2, -uTime * 0.15));
          float foam = foamZone * smoothstep(0.42, 0.75, lace);
          float sparkle = smoothstep(0.78, 1.0, g_noise(vWp.xz * 5.0 + uTime * 0.6)) * 0.25;
          col += vec3(sparkle);
          col = mix(col, vec3(0.97, 0.99, 1.0), clamp(foam, 0.0, 0.95));
          diffuseColor.rgb = col;
        }
        `,
      )
    }
    return mat
  }, [])

  return <mesh geometry={geometry} material={material} renderOrder={2} />
}
