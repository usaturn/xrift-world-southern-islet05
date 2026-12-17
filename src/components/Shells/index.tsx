import { useMemo } from 'react'
import { BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, MeshPhysicalMaterial, TubeGeometry, Vector3 } from 'three'
import { coastRadius, islandHeight, mulberry32 } from '../../lib/island'
import { mergeColored, paint } from '../../lib/merge'

/** 巻貝：対数螺旋の中心線に沿う管（先端ほど細い） */
const makeSpiralShell = (scale: number, tint: [number, number, number]) => {
  const points: Vector3[] = []
  const turns = 3.2
  const steps = 42
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const a = t * turns * Math.PI * 2
    const r = 0.085 * (1 - t * 0.82) * scale
    points.push(
      new Vector3(Math.cos(a) * r * 0.8, (1 - t) * 0.16 * scale, Math.sin(a) * r * 0.8),
    )
  }
  const curve = new CatmullRomCurve3(points)
  const geo = new TubeGeometry(curve, 64, 0.045 * scale, 8, false)
  // 管を中心線の進行で細らせる代わりに、頂点カラーで縞を付ける
  const pos = geo.attributes.position
  const colors = new Float32Array(pos.count * 3)
  for (let i = 0; i < pos.count; i++) {
    const band = 0.82 + 0.28 * Math.sin(pos.getY(i) * 90)
    colors[i * 3] = tint[0] * band
    colors[i * 3 + 1] = tint[1] * band
    colors[i * 3 + 2] = tint[2] * band
  }
  geo.setAttribute('color', new Float32BufferAttribute(colors, 3))
  return geo
}

/** 二枚貝：扇形に膨らませ、放射状の溝を掘る */
const makeBivalve = (scale: number, tint: [number, number, number]) => {
  const geo = new BufferGeometry()
  const radial = 22
  const rings = 9
  const positions: number[] = []
  const colors: number[] = []
  const uvs: number[] = []
  const indices: number[] = []
  for (let j = 0; j <= rings; j++) {
    const t = j / rings
    const r = t * 0.11 * scale
    for (let i = 0; i <= radial; i++) {
      const a = (i / radial) * Math.PI * 1.55 - Math.PI * 0.28
      const groove = 1 - 0.16 * Math.abs(Math.sin(a * 7))
      const x = Math.cos(a) * r
      const z = Math.sin(a) * r * 0.8
      const y = Math.sin(t * Math.PI) * 0.028 * scale * groove + 0.008
      positions.push(x, y, z)
      const band = 0.8 + 0.3 * t
      colors.push(tint[0] * band, tint[1] * band, tint[2] * band)
      uvs.push(i / radial, t)
    }
  }
  for (let j = 0; j < rings; j++) {
    for (let i = 0; i < radial; i++) {
      const a = j * (radial + 1) + i
      const b = a + radial + 1
      indices.push(a, b, a + 1, a + 1, b, b + 1)
    }
  }
  geo.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geo.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

const TINTS: [number, number, number][] = [
  [0.96, 0.88, 0.78],
  [0.92, 0.72, 0.62],
  [0.85, 0.78, 0.88],
  [0.95, 0.82, 0.66],
]

/** 漂着帯に散らした貝殻（1 メッシュに結合） */
export const Shells = () => {
  const geometry = useMemo(() => {
    const rand = mulberry32(7712)
    const parts: BufferGeometry[] = []
    for (let i = 0; i < 46; i++) {
      const tint = TINTS[i % TINTS.length]
      const isSpiral = i % 3 !== 2
      const g = isSpiral
        ? makeSpiralShell(0.8 + rand() * 0.7, tint)
        : makeBivalve(0.9 + rand() * 0.8, tint)
      // 漂着帯：波が届く上限の少し内側に沿わせる
      const angle = rand() * Math.PI * 2
      const coast = coastRadius(angle)
      const r = coast * (0.9 + rand() * 0.12)
      const x = Math.cos(angle) * r
      const z = Math.sin(angle) * r
      const y = islandHeight(x, z)
      g.rotateY(rand() * Math.PI * 2)
      g.rotateX((rand() - 0.5) * 0.35)
      g.translate(x, y + 0.015, z)
      parts.push(g)
    }
    return mergeColored(parts)
  }, [])

  const material = useMemo(
    () =>
      new MeshPhysicalMaterial({
        vertexColors: true,
        roughness: 0.38,
        clearcoat: 0.45,
        clearcoatRoughness: 0.5,
        iridescence: 0.18,
        iridescenceIOR: 1.3,
      }),
    [],
  )
  return <mesh geometry={geometry} material={material} castShadow receiveShadow />
}

/** 拾える大きな貝（目印用） */
export const HeroShellGeometry = () => {
  const geometry = useMemo(() => makeSpiralShell(2.4, [0.97, 0.9, 0.8]), [])
  const material = useMemo(
    () =>
      new MeshPhysicalMaterial({
        vertexColors: true,
        roughness: 0.3,
        clearcoat: 0.7,
        clearcoatRoughness: 0.35,
        iridescence: 0.35,
        iridescenceIOR: 1.3,
      }),
    [],
  )
  return <mesh geometry={geometry} material={material} castShadow />
}

export { paint }
