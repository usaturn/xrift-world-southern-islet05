import { useMemo } from 'react'
import { RigidBody } from '@react-three/rapier'
import { MeshStandardMaterial, PlaneGeometry } from 'three'
import { islandHeight } from '../../lib/island'
import { GLSL_NOISE, uTime } from '../../lib/shared'

/**
 * 島の地形。乾いた砂・濡れた砂・泡・浅瀬の色分けはシェーダーで行う。
 * 波が寄せる高さまで砂が黒くなり、引いた後は薄い泡の膜が残って乾いていく。
 */
export const Island = () => {
  const geometry = useMemo(() => {
    const geo = new PlaneGeometry(120, 120, 190, 190)
    geo.rotateX(-Math.PI / 2)
    const pos = geo.attributes.position
    for (let i = 0; i < pos.count; i++) {
      pos.setY(i, islandHeight(pos.getX(i), pos.getZ(i)))
    }
    geo.computeVertexNormals()
    return geo
  }, [])

  const material = useMemo(() => {
    const mat = new MeshStandardMaterial({ color: '#ffffff', roughness: 0.95, metalness: 0 })
    mat.customProgramCacheKey = () => 'island-v1'
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = uTime as never
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          '#include <common>\nvarying vec3 vPos;',
        )
        .replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvPos = position;',
        )
      shader.fragmentShader = (GLSL_NOISE + 'uniform float uTime;\nvarying vec3 vPos;\nfloat gWet = 0.0;\n' + shader.fragmentShader)
        .replace(
          '#include <color_fragment>',
          /* glsl */ `
          #include <color_fragment>
          {
            float h = vPos.y;
            float nLarge = g_fbm(vPos.xz * 0.33);
            float nFine = g_noise(vPos.xz * 7.0);
            vec3 drySand = mix(vec3(0.94, 0.85, 0.63), vec3(0.87, 0.75, 0.51), nLarge);
            drySand *= 0.96 + 0.08 * nFine;
            float swash = 0.5 + 0.5 * sin(uTime * 0.75 - 0.6);
            float wetLevel = 0.10 + 0.44 * swash;
            float wet = 1.0 - smoothstep(wetLevel - 0.05, wetLevel + 0.12, h);
            float damp = 1.0 - smoothstep(0.42, 0.78, h);
            float wetAll = max(wet, damp * 0.68);
            gWet = wetAll;
            vec3 wetSand = drySand * vec3(0.40, 0.36, 0.32);
            vec3 col = mix(drySand, wetSand, wetAll);
            col = mix(col, vec3(0.60, 0.65, 0.50), smoothstep(0.03, -0.7, h));
            float lace = g_fbm(vPos.xz * 2.3 + vec2(uTime * 0.22, -uTime * 0.17));
            float foamBand = smoothstep(0.17, 0.03, abs(h - (wetLevel - 0.04)));
            float foam = foamBand * smoothstep(0.40, 0.72, lace) * (0.30 + 0.70 * swash);
            float film = (1.0 - smoothstep(wetLevel, wetLevel + 0.28, h))
              * smoothstep(0.62, 0.88, g_fbm(vPos.xz * 3.1 - uTime * 0.04))
              * 0.16 * (1.0 - swash);
            col = mix(col, vec3(0.97, 0.99, 1.0), clamp(foam + film, 0.0, 0.9));
            float veg = smoothstep(1.35, 2.2, h) * smoothstep(0.46, 0.72, g_fbm(vPos.xz * 0.5 + 13.0));
            col = mix(col, vec3(0.30, 0.46, 0.24), veg * 0.8);
            diffuseColor.rgb = col;
          }
          `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          /* glsl */ `
          #include <roughnessmap_fragment>
          roughnessFactor = mix(roughnessFactor, 0.22, gWet * 0.85);
          `,
        )
    }
    return mat
  }, [])

  return (
    <RigidBody type="fixed" colliders="trimesh" friction={1} restitution={0}>
      <mesh geometry={geometry} material={material} receiveShadow />
    </RigidBody>
  )
}
