import { useMemo } from 'react'
import { LatheGeometry, MeshPhysicalMaterial, Vector2 } from 'three'

/**
 * 漂着したガラス瓶。回転体で胴から口までを滑らかに作る。
 * 本物の透過は使わず、フレネル反射と濃い緑でガラスらしさを出す。
 */
export const BottleBody = () => {
  const glassGeo = useMemo(() => {
    const pts: Vector2[] = [
      new Vector2(0.001, 0),
      new Vector2(0.075, 0),
      new Vector2(0.088, 0.02),
      new Vector2(0.09, 0.16),
      new Vector2(0.082, 0.24),
      new Vector2(0.045, 0.3),
      new Vector2(0.032, 0.32),
      new Vector2(0.032, 0.38),
      new Vector2(0.04, 0.39),
      new Vector2(0.04, 0.41),
      new Vector2(0.03, 0.41),
    ]
    return new LatheGeometry(pts, 28)
  }, [])
  const glassMat = useMemo(
    () =>
      new MeshPhysicalMaterial({
        color: '#2e7d5b',
        roughness: 0.12,
        metalness: 0,
        transparent: true,
        opacity: 0.62,
        clearcoat: 1,
        clearcoatRoughness: 0.12,
        reflectivity: 0.9,
      }),
    [],
  )
  return (
    <group rotation={[Math.PI / 2.25, 0, 0.4]}>
      <mesh geometry={glassGeo} material={glassMat} castShadow />
      {/* 中の濃い部分（水と砂） */}
      <mesh position={[0, 0.05, 0]}>
        <cylinderGeometry args={[0.07, 0.075, 0.1, 16]} />
        <meshStandardMaterial color="#274435" roughness={0.4} />
      </mesh>
      {/* コルク */}
      <mesh position={[0, 0.4, 0]}>
        <cylinderGeometry args={[0.028, 0.03, 0.045, 12]} />
        <meshStandardMaterial color="#b08c5a" roughness={0.95} />
      </mesh>
    </group>
  )
}
