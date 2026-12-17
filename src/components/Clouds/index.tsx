import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Group, MeshStandardMaterial, SphereGeometry, Vector3 } from 'three'
import { fbm2, mulberry32 } from '../../lib/island'
import { mergeColored } from '../../lib/merge'
import { BufferGeometry, Float32BufferAttribute } from 'three'

/**
 * 真っ白な雲。球をノイズで膨らませた塊を重ね、下面だけ僅かに陰影を付ける。
 * 風でゆっくり東へ漂い、端まで行ったら反対側へ戻る。
 */
const makeCloudGeometry = (seed: number) => {
  const rand = mulberry32(seed)
  const parts: BufferGeometry[] = []
  const puffs = 6 + Math.floor(rand() * 4)
  for (let i = 0; i < puffs; i++) {
    const rx = (i / puffs - 0.5) * 15 + (rand() - 0.5) * 4
    const rz = (rand() - 0.5) * 6
    const r = 2.6 + rand() * 3.2
    const geo = new SphereGeometry(r, 18, 12)
    const pos = geo.attributes.position
    const v = new Vector3()
    for (let j = 0; j < pos.count; j++) {
      v.fromBufferAttribute(pos, j)
      const n = fbm2(v.x * 0.35 + seed, v.y * 0.35 + v.z * 0.3, 3)
      v.multiplyScalar(0.82 + n * 0.45)
      // 底を平らにして雲らしくする
      v.y *= 0.52
      if (v.y < -r * 0.3) v.y = -r * 0.3 - (v.y + r * 0.3) * 0.25
      pos.setXYZ(j, v.x + rx, v.y + (rand() * 0.1), v.z + rz)
    }
    geo.computeVertexNormals()
    // 下面をほんの少し灰色に（光の回り込みの代用）
    const colors = new Float32Array(pos.count * 3)
    for (let j = 0; j < pos.count; j++) {
      const ny = geo.attributes.normal.getY(j)
      const shade = 0.9 + 0.1 * Math.max(0, ny)
      colors[j * 3] = shade
      colors[j * 3 + 1] = shade * 0.99
      colors[j * 3 + 2] = shade * 1.0
    }
    geo.setAttribute('color', new Float32BufferAttribute(colors, 3))
    parts.push(geo)
  }
  return mergeColored(parts)
}

const CLOUDS: { seed: number; pos: [number, number, number]; scale: number; speed: number }[] = [
  { seed: 11, pos: [-70, 52, -120], scale: 1.5, speed: 0.55 },
  { seed: 23, pos: [40, 60, -160], scale: 2.0, speed: 0.4 },
  { seed: 37, pos: [110, 48, -60], scale: 1.2, speed: 0.7 },
  { seed: 41, pos: [-130, 58, 30], scale: 1.7, speed: 0.45 },
  { seed: 53, pos: [80, 66, 90], scale: 1.4, speed: 0.5 },
  { seed: 67, pos: [-40, 46, 140], scale: 1.1, speed: 0.65 },
  { seed: 71, pos: [150, 62, 130], scale: 1.8, speed: 0.35 },
]

export const Clouds = () => {
  const groupRef = useRef<Group>(null)
  const material = useMemo(
    () =>
      new MeshStandardMaterial({
        vertexColors: true,
        roughness: 1,
        metalness: 0,
        emissive: '#ffffff',
        emissiveIntensity: 0.55,
        flatShading: false,
      }),
    [],
  )
  const geometries = useMemo(() => CLOUDS.map((c) => makeCloudGeometry(c.seed)), [])

  useFrame((_, delta) => {
    const g = groupRef.current
    if (!g) return
    g.children.forEach((child, i) => {
      child.position.x += CLOUDS[i].speed * delta
      if (child.position.x > 240) child.position.x = -240
    })
  })

  return (
    <group ref={groupRef}>
      {CLOUDS.map((cloud, i) => (
        <mesh
          key={cloud.seed}
          geometry={geometries[i]}
          material={material}
          position={cloud.pos}
          scale={cloud.scale}
        />
      ))}
    </group>
  )
}
