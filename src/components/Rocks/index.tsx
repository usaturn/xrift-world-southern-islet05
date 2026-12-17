import { useMemo } from 'react'
import { IcosahedronGeometry, MeshStandardMaterial, Vector3 } from 'three'
import { fbm2, islandHeight, noise2 } from '../../lib/island'

/** 岩。多面体をノイズで崩し、面を際立たせる。岸と浅瀬に置く */
const makeRock = (radius: number, seed: number) => {
  const geo = new IcosahedronGeometry(radius, 3)
  const pos = geo.attributes.position
  const v = new Vector3()
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i)
    const n =
      fbm2(v.x * 0.8 + seed, v.y * 0.8 + v.z * 0.6 + seed, 4) * 0.55 +
      noise2(v.z * 1.7 + seed, v.x * 1.3) * 0.2
    v.multiplyScalar(0.78 + n)
    v.y *= 0.72
    pos.setXYZ(i, v.x, v.y, v.z)
  }
  geo.computeVertexNormals()
  return geo
}

const ROCKS: { pos: [number, number]; r: number; seed: number; rot: number }[] = [
  { pos: [20, 15], r: 1.5, seed: 3, rot: 0.4 },
  { pos: [24, 8], r: 0.9, seed: 7, rot: 1.9 },
  { pos: [-19, 17], r: 1.2, seed: 11, rot: 2.8 },
  { pos: [-25, -6], r: 1.8, seed: 13, rot: 0.9 },
  { pos: [-14, -19], r: 0.8, seed: 17, rot: 1.4 },
  { pos: [9, -22], r: 1.4, seed: 19, rot: 2.2 },
  { pos: [21, -13], r: 0.7, seed: 23, rot: 0.2 },
  { pos: [4, 23], r: 0.95, seed: 29, rot: 1.1 },
]

export const Rocks = () => {
  const material = useMemo(
    () =>
      new MeshStandardMaterial({
        color: '#7d7a72',
        roughness: 0.92,
        metalness: 0.02,
        flatShading: true,
      }),
    [],
  )
  const geos = useMemo(() => ROCKS.map((r) => makeRock(r.r, r.seed)), [])
  return (
    <group>
      {ROCKS.map((rock, i) => {
        const y = islandHeight(rock.pos[0], rock.pos[1])
        return (
          <mesh
            key={i}
            geometry={geos[i]}
            material={material}
            position={[rock.pos[0], y + rock.r * 0.18, rock.pos[1]]}
            rotation={[0, rock.rot, 0]}
            castShadow
            receiveShadow
          />
        )
      })}
    </group>
  )
}
