import { useLayoutEffect, useMemo, useRef } from 'react'
import { BufferGeometry, Float32BufferAttribute, InstancedMesh, Matrix4, MeshStandardMaterial, Quaternion, Vector3 } from 'three'
import { coastRadius, islandHeight, mulberry32 } from '../../lib/island'
import { uTime } from '../../lib/shared'

/**
 * 浜草。細長いリボンの株を乾いた砂の側だけに敷く。
 * 先端だけが風で揺れる（根元はシェーダーで固定）。
 */
const buildBladeTuft = () => {
  const positions: number[] = []
  const colors: number[] = []
  const uvs: number[] = []
  const indices: number[] = []
  let base = 0
  const blades = 7
  for (let b = 0; b < blades; b++) {
    const ang = (b / blades) * Math.PI * 2
    const tilt = 0.25 + (b % 3) * 0.14
    const h = 0.55 + (b % 4) * 0.12
    const dx = Math.cos(ang)
    const dz = Math.sin(ang)
    const segs = 3
    for (let j = 0; j <= segs; j++) {
      const t = j / segs
      const w = 0.035 * (1 - t)
      const bend = tilt * t * t
      const cx = dx * bend
      const cz = dz * bend
      const y = t * h
      positions.push(cx - dz * w, y, cz + dx * w, cx + dz * w, y, cz - dx * w)
      const shade = 0.75 + t * 0.45
      colors.push(0.22 * shade, 0.42 * shade, 0.16 * shade, 0.22 * shade, 0.42 * shade, 0.16 * shade)
      uvs.push(0, t, 1, t)
    }
    for (let j = 0; j < segs; j++) {
      const a = base + j * 2
      indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3)
    }
    base += (segs + 1) * 2
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geo.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

const COUNT = 420

export const Grass = () => {
  const ref = useRef<InstancedMesh>(null)
  const geometry = useMemo(buildBladeTuft, [])
  const material = useMemo(() => {
    const mat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: 2 })
    mat.customProgramCacheKey = () => 'grass-v1'
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = uTime as never
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;')
        .replace(
          '#include <begin_vertex>',
          /* glsl */ `
          #include <begin_vertex>
          #ifdef USE_INSTANCING
            float gPhase = instanceMatrix[3][0] * 1.7 + instanceMatrix[3][2] * 2.3;
            float gSway = uv.y * uv.y;
            transformed.x += sin(uTime * 1.6 + gPhase) * 0.06 * gSway;
            transformed.z += cos(uTime * 1.15 + gPhase * 1.3) * 0.05 * gSway;
          #endif
          `,
        )
    }
    return mat
  }, [])

  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    const rand = mulberry32(20261217)
    const m = new Matrix4()
    const q = new Quaternion()
    const up = new Vector3(0, 1, 0)
    let placed = 0
    let guard = 0
    while (placed < COUNT && guard < COUNT * 30) {
      guard++
      const angle = rand() * Math.PI * 2
      const coast = coastRadius(angle)
      const d = 0.38 + rand() * 0.5
      const r = coast * d
      const x = Math.cos(angle) * r
      const z = Math.sin(angle) * r
      const y = islandHeight(x, z)
      if (y < 0.45) continue
      q.setFromAxisAngle(up, rand() * Math.PI * 2)
      const s = 0.8 + rand() * 0.9
      m.compose(new Vector3(x, y - 0.03, z), q, new Vector3(s, s * (0.9 + rand() * 0.4), s))
      mesh.setMatrixAt(placed, m)
      placed++
    }
    mesh.count = placed
    mesh.instanceMatrix.needsUpdate = true
  }, [])

  return <instancedMesh ref={ref} args={[geometry, material, COUNT]} receiveShadow />
}
