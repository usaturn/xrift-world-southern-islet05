import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Group, SphereGeometry, Vector3 } from 'three'
import { fbm2, islandHeight } from '../../lib/island'

/**
 * 蟹。甲羅は潰した塊、脚は関節のある細い管。
 * 波打ち際を横歩きし、ときどき止まってハサミを上げる。
 */
const makeShellGeometry = () => {
  const geo = new SphereGeometry(0.21, 18, 12)
  const pos = geo.attributes.position
  const v = new Vector3()
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i)
    const n = fbm2(v.x * 6 + 3, v.z * 6, 3)
    v.x *= 1.25 * (0.94 + n * 0.1)
    v.y *= 0.52
    v.z *= 0.92 * (0.94 + n * 0.1)
    // 前縁を少し尖らせる
    if (v.z > 0.08) v.z *= 1.08
    pos.setXYZ(i, v.x, Math.max(v.y, -0.02), v.z)
  }
  geo.computeVertexNormals()
  return geo
}

const Leg = ({ side, index }: { side: 1 | -1; index: number }) => {
  const ref = useRef<Group>(null)
  useFrame((state) => {
    if (!ref.current) return
    const t = state.clock.elapsedTime
    // 歩行の位相を脚ごとにずらす。止まっている間は静止する
    const walkCycle = Math.sin(t * 0.45)
    const walking = walkCycle > -0.2 ? 1 : 0
    ref.current.rotation.x = Math.sin(t * 9 + index * 1.1 + side) * 0.28 * walking
  })
  const z = -0.08 + index * 0.085
  return (
    <group ref={ref} position={[side * 0.2, 0.02, z]} rotation={[0, 0, side * 0.7]}>
      <mesh position={[side * 0.09, -0.02, 0]} rotation={[0, 0, side * 1.15]}>
        <cylinderGeometry args={[0.012, 0.016, 0.2, 6]} />
        <meshStandardMaterial color="#b8452a" roughness={0.7} />
      </mesh>
      <mesh position={[side * 0.17, -0.09, 0]} rotation={[0, 0, side * 0.35]}>
        <cylinderGeometry args={[0.008, 0.012, 0.18, 6]} />
        <meshStandardMaterial color="#a53c24" roughness={0.75} />
      </mesh>
    </group>
  )
}

export const Crab = () => {
  const rootRef = useRef<Group>(null)
  const clawL = useRef<Group>(null)
  const clawR = useRef<Group>(null)
  const shellGeo = useMemo(makeShellGeometry, [])

  useFrame((state) => {
    const root = rootRef.current
    if (!root) return
    const t = state.clock.elapsedTime
    // 南の波打ち際をゆっくり往復する（止まる時間を含む）
    const journey = Math.sin(t * 0.11)
    const x = journey * 11
    const z = 20.5 + Math.sin(t * 0.23) * 1.1
    const y = islandHeight(x, z)
    root.position.set(x, y + 0.1, z)
    // 進行は横方向。体は常に海（+Z）を向く
    root.rotation.y = Math.cos(t * 0.11) >= 0 ? 0 : Math.PI
    // 歩行の小さな上下動と傾き
    const walking = Math.sin(t * 0.45) > -0.2
    root.position.y += walking ? Math.abs(Math.sin(t * 9)) * 0.012 : 0
    root.rotation.z = walking ? Math.sin(t * 9) * 0.03 : 0
    // ときどきハサミを掲げる
    const raise = Math.max(0, Math.sin(t * 0.45 + 1.2)) > 0.92 ? 0.7 : 0.08
    if (clawL.current) clawL.current.rotation.x = -raise
    if (clawR.current) clawR.current.rotation.x = -raise * 0.8
  })

  return (
    <group ref={rootRef}>
      <mesh geometry={shellGeo} castShadow>
        <meshStandardMaterial color="#c94f30" roughness={0.55} />
      </mesh>
      {/* 腹側 */}
      <mesh position={[0, -0.015, 0]} scale={[1.1, 0.4, 0.85]}>
        <sphereGeometry args={[0.19, 12, 8]} />
        <meshStandardMaterial color="#e8c9a8" roughness={0.8} />
      </mesh>
      {/* 目 */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.07, 0.09, 0.15]}>
          <mesh position={[0, 0.03, 0]}>
            <cylinderGeometry args={[0.008, 0.01, 0.07, 6]} />
            <meshStandardMaterial color="#8f341f" roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.07, 0]}>
            <sphereGeometry args={[0.02, 8, 8]} />
            <meshStandardMaterial color="#1d1210" roughness={0.3} />
          </mesh>
        </group>
      ))}
      {/* ハサミ */}
      {[-1, 1].map((s) => (
        <group
          key={`claw-${s}`}
          ref={s < 0 ? clawL : clawR}
          position={[s * 0.16, 0.0, 0.2]}
        >
          <mesh position={[s * 0.05, 0.0, 0.06]} rotation={[0.5, 0, s * 0.6]}>
            <cylinderGeometry args={[0.014, 0.02, 0.14, 6]} />
            <meshStandardMaterial color="#b8452a" roughness={0.65} />
          </mesh>
          <mesh position={[s * 0.09, 0.02, 0.13]} scale={[0.8, 0.65, 1.25]}>
            <sphereGeometry args={[0.055, 10, 8]} />
            <meshStandardMaterial color="#d4583a" roughness={0.55} />
          </mesh>
        </group>
      ))}
      {[-1, 1].map((side) =>
        [0, 1, 2].map((i) => <Leg key={`${side}-${i}`} side={side as 1 | -1} index={i} />),
      )}
    </group>
  )
}
