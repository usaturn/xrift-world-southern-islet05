import { useMemo } from 'react'
import { BufferGeometry, Float32BufferAttribute, MeshStandardMaterial, Vector3 } from 'three'
import { fbm2, islandHeight } from '../../lib/island'
import { uTime } from '../../lib/shared'

/**
 * ヤシ。幹は曲線に沿う輪の積み重ね（根元が太く節が膨らむ）、
 * 葉はしなるリボンを放射状に配置し、先端だけ風で揺らす。
 */
const buildTrunk = (height: number, lean: number, leanDir: number) => {
  const radial = 10
  const rings = 16
  const positions: number[] = []
  const colors: number[] = []
  const uvs: number[] = []
  const indices: number[] = []
  for (let j = 0; j <= rings; j++) {
    const t = j / rings
    const bend = lean * t * t
    const cx = Math.cos(leanDir) * bend
    const cz = Math.sin(leanDir) * bend
    const radius = 0.24 * (1 - t * 0.62) * (1 + 0.10 * Math.sin(t * 40))
    const y = t * height
    for (let i = 0; i <= radial; i++) {
      const a = (i / radial) * Math.PI * 2
      const ringShade = 0.82 + 0.18 * Math.sin(t * 40 + 1.2)
      const streak = 0.9 + 0.2 * fbm2(Math.cos(a) * 2 + 5, t * 9, 3)
      positions.push(cx + Math.cos(a) * radius, y, cz + Math.sin(a) * radius)
      colors.push(0.48 * ringShade * streak, 0.36 * ringShade * streak, 0.25 * ringShade * streak)
      uvs.push(i / radial, t)
    }
  }
  for (let j = 0; j < rings; j++) {
    for (let i = 0; i < radial; i++) {
      const a = j * (radial + 1) + i
      const b = a + radial + 1
      indices.push(a, b, a + 1, b, b + 1, a + 1)
    }
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geo.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  // 樹冠の中心（葉と実の付け根）
  const top = new Vector3(Math.cos(leanDir) * lean, height, Math.sin(leanDir) * lean)
  return { geo, top }
}

const buildFrond = (length: number, droop: number, dead: boolean) => {
  const segs = 14
  const positions: number[] = []
  const colors: number[] = []
  const uvs: number[] = []
  const indices: number[] = []
  for (let j = 0; j <= segs; j++) {
    const t = j / segs
    const along = t * length
    const y = -droop * t * t * length * 0.42 + Math.sin(t * Math.PI) * 0.22
    // 幅は付け根で細く、途中で広がり、先端で消える。縁を刻んで小葉らしくする
    const baseW = 0.36 * Math.sin(Math.PI * Math.min(1, t * 1.12 + 0.04)) * (1 - t * 0.55)
    const jag = j % 2 === 0 ? 1 : 0.62
    const w = baseW * jag
    const ridge = 0.05 * (1 - t)
    // 左・中央（葉軸）・右の 3 列
    const row: [number, number][] = [
      [-w, 0],
      [0, ridge],
      [w, 0],
    ]
    for (const [off, ry] of row) {
      positions.push(along, y + ry, off)
      const tipMix = t * t
      if (dead) colors.push(0.55, 0.42, 0.22)
      else
        colors.push(
          0.16 + tipMix * 0.35,
          0.38 + tipMix * 0.22,
          0.14 + tipMix * 0.05,
        )
      uvs.push(t, off === 0 ? 0.5 : off < 0 ? 0 : 1)
    }
  }
  for (let j = 0; j < segs; j++) {
    const a = j * 3
    const b = a + 3
    indices.push(a, b, a + 1, a + 1, b, b + 1, a + 1, b + 1, a + 2, a + 2, b + 1, b + 2)
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geo.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

const PalmTree = ({
  position,
  height = 6.5,
  lean = 1.1,
  leanDir = 0,
  rotationY = 0,
  seed = 1,
}: {
  position: [number, number, number]
  height?: number
  lean?: number
  leanDir?: number
  rotationY?: number
  seed?: number
}) => {
  const { trunkGeo, frondGeos, top, nutGeo } = useMemo(() => {
    const trunk = buildTrunk(height, lean, leanDir)
    const fronds: BufferGeometry[] = []
    const count = 11
    for (let i = 0; i < count; i++) {
      const g = buildFrond(3.1 + (i % 3) * 0.35, 0.75 + (i % 4) * 0.16, false)
      g.rotateX(((i * 2.399) % 0.9) - 0.35)
      g.rotateY((i / count) * Math.PI * 2 + seed)
      g.translate(trunk.top.x, trunk.top.y, trunk.top.z)
      fronds.push(g)
    }
    for (let i = 0; i < 3; i++) {
      const g = buildFrond(2.2, 1.9, true)
      g.rotateY(seed + i * 2.1)
      g.translate(trunk.top.x, trunk.top.y - 0.12, trunk.top.z)
      fronds.push(g)
    }
    // ココナッツ：少し潰した球を樹冠の下に 3 個
    const nuts: number[] = []
    void nuts
    return { trunkGeo: trunk.geo, frondGeos: fronds, top: trunk.top, nutGeo: null }
  }, [height, lean, leanDir, seed])

  const trunkMat = useMemo(
    () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }),
    [],
  )
  const frondMat = useMemo(() => {
    const mat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: 2 })
    mat.customProgramCacheKey = () => 'palm-frond-v1'
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = uTime as never
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;')
        .replace(
          '#include <begin_vertex>',
          /* glsl */ `
          #include <begin_vertex>
          {
            float swayW = uv.x * uv.x;
            transformed.y += sin(uTime * 1.25 + uv.x * 2.4 + position.x * 0.4) * 0.14 * swayW;
            transformed.z += cos(uTime * 0.9 + uv.x * 1.8) * 0.10 * swayW;
          }
          `,
        )
    }
    return mat
  }, [])

  void nutGeo
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh geometry={trunkGeo} material={trunkMat} castShadow receiveShadow />
      {frondGeos.map((g, i) => (
        <mesh key={i} geometry={g} material={frondMat} castShadow />
      ))}
      {[0, 1, 2].map((i) => (
        <mesh
          key={`nut-${i}`}
          position={[
            top.x + Math.cos(i * 2.1 + seed) * 0.22,
            top.y - 0.28,
            top.z + Math.sin(i * 2.1 + seed) * 0.22,
          ]}
          castShadow
        >
          <sphereGeometry args={[0.16, 10, 8]} />
          <meshStandardMaterial color={i === 0 ? '#6d7a35' : '#7a6238'} roughness={0.8} />
        </mesh>
      ))}
    </group>
  )
}

const PALMS: { pos: [number, number, number]; height: number; lean: number; leanDir: number; seed: number }[] = [
  { pos: [-7, 0, 13], height: 7.2, lean: 1.5, leanDir: 2.4, seed: 1 },
  { pos: [6.5, 0, 10], height: 6.4, lean: 1.0, leanDir: -0.7, seed: 2 },
  { pos: [-11, 0, -3], height: 7.8, lean: 0.8, leanDir: 0.6, seed: 3 },
  { pos: [10, 0, -7], height: 6.8, lean: 1.3, leanDir: 2.9, seed: 4 },
  { pos: [-4, 0, -12], height: 6.1, lean: 0.6, leanDir: 1.8, seed: 5 },
  { pos: [3.5, 0, -4.5], height: 5.6, lean: 0.9, leanDir: -2.2, seed: 6 },
  { pos: [13.5, 0, 4.5], height: 7.4, lean: 1.6, leanDir: 1.2, seed: 7 },
  { pos: [11, 0, 17], height: 6.9, lean: 1.9, leanDir: 0.9, seed: 8 },
  { pos: [-10.5, 0, 16], height: 6.2, lean: 1.7, leanDir: 2.2, seed: 9 },
]

export const Palms = () => (
  <group>
    {PALMS.map((p, i) => (
      <PalmTree
        key={i}
        position={[p.pos[0], islandHeight(p.pos[0], p.pos[2]) - 0.15, p.pos[2]]}
        height={p.height}
        lean={p.lean}
        leanDir={p.leanDir}
        seed={p.seed}
      />
    ))}
  </group>
)
