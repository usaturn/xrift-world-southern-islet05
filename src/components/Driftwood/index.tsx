import { useMemo } from 'react'
import { CatmullRomCurve3, MeshStandardMaterial, TubeGeometry, Vector3 } from 'three'
import { islandHeight } from '../../lib/island'

/** 流木。曲がった管に枝分かれを付け、白っぽく乾いた木肌にする */
const Log = ({ position, rotationY, scale = 1 }: { position: [number, number, number]; rotationY: number; scale?: number }) => {
  const geo = useMemo(() => {
    const curve = new CatmullRomCurve3([
      new Vector3(-1.5, 0.05, 0),
      new Vector3(-0.6, 0.14, 0.18),
      new Vector3(0.3, 0.08, -0.1),
      new Vector3(1.1, 0.16, 0.12),
      new Vector3(1.7, 0.05, 0),
    ])
    return new TubeGeometry(curve, 24, 0.13, 9, false)
  }, [])
  const branchGeo = useMemo(() => {
    const curve = new CatmullRomCurve3([
      new Vector3(0.2, 0.1, 0),
      new Vector3(0.5, 0.3, 0.25),
      new Vector3(0.8, 0.42, 0.4),
    ])
    return new TubeGeometry(curve, 10, 0.055, 7, false)
  }, [])
  const mat = useMemo(
    () => new MeshStandardMaterial({ color: '#b3a58f', roughness: 0.95 }),
    [],
  )
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      <mesh geometry={geo} material={mat} castShadow receiveShadow />
      <mesh geometry={branchGeo} material={mat} castShadow />
    </group>
  )
}

export const Driftwood = () => (
  <group>
    <Log position={[14, islandHeight(14, 16) + 0.02, 16]} rotationY={0.7} />
    <Log position={[-16, islandHeight(-16, 10) + 0.02, 10]} rotationY={2.4} scale={0.8} />
    <Log position={[-6, islandHeight(-6, -18) + 0.02, -18]} rotationY={-0.5} scale={1.15} />
  </group>
)
