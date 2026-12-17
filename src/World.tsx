import { useEffect } from 'react'
import { useThree } from '@react-three/fiber'
import { RigidBody } from '@react-three/rapier'
import { Fog } from 'three'
import { Grabbable, SpawnPoint } from '@xrift/world-components'
import { COLORS, SUN_POSITION } from './constants'
import { islandHeight } from './lib/island'
import { TimeDriver } from './lib/shared'
import { SkyDome } from './components/SkyDome'
import { Clouds } from './components/Clouds'
import { Island } from './components/Island'
import { Ocean } from './components/Ocean'
import { Palms } from './components/Palm'
import { Grass } from './components/Grass'
import { Rocks } from './components/Rocks'
import { Crab } from './components/Crab'
import { HeroShellGeometry, Shells } from './components/Shells'
import { BottleBody } from './components/Bottle'
import { Driftwood } from './components/Driftwood'
import { SignBoard } from './components/SignBoard'

export interface WorldProps {
  position?: [number, number, number]
  scale?: number
}

/** 地平線で海と空を溶かす薄い霧 */
const FogSetup = () => {
  const scene = useThree((s) => s.scene)
  useEffect(() => {
    scene.fog = new Fog(COLORS.fog, 90, 380)
    return () => {
      scene.fog = null
    }
  }, [scene])
  return null
}

/** 島の外へ落ちないための見えない外周（地形の深みと合わせて自然に止める） */
const Boundary = () => (
  <group>
    {Array.from({ length: 16 }, (_, i) => {
      const a = (i / 16) * Math.PI * 2
      const r = 34
      return (
        <RigidBody key={i} type="fixed" colliders="cuboid" friction={0} restitution={0}>
          <mesh position={[Math.cos(a) * r, 2, Math.sin(a) * r]} rotation={[0, -a, 0]} visible={false}>
            <boxGeometry args={[13.5, 8, 1]} />
            <meshBasicMaterial visible={false} />
          </mesh>
        </RigidBody>
      )
    })}
  </group>
)

export const World: React.FC<WorldProps> = ({ position = [0, 0, 0], scale = 1 }) => {
  const spawnY = islandHeight(0, 19)
  const bottleY = islandHeight(5.5, 18.5)
  const shellY = islandHeight(-3.5, 20)
  return (
    <group position={position} scale={scale}>
      <TimeDriver />
      <FogSetup />

      {/* ========== 空と光 ========== */}
      <SkyDome />
      <Clouds />
      <hemisphereLight args={[COLORS.skyLight, COLORS.sandBounce, 0.85]} />
      <directionalLight
        position={SUN_POSITION}
        intensity={2.4}
        color={COLORS.sun}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-far={160}
        shadow-camera-left={-36}
        shadow-camera-right={36}
        shadow-camera-top={36}
        shadow-camera-bottom={-36}
        shadow-bias={-0.0004}
      />

      {/* ========== 島と海 ========== */}
      <Island />
      <Ocean />
      <Boundary />

      {/* ========== 植生と岩 ========== */}
      <Palms />
      <Grass />
      <Rocks />
      <Driftwood />

      {/* ========== 生き物と小物 ========== */}
      <Crab />
      <Shells />
      <Grabbable
        id="glass-bottle"
        transform={{
          position: { x: 5.5, y: bottleY + 0.12, z: 18.5 },
          rotation: { x: 0, y: 0.7, z: 0 },
        }}
      >
        <BottleBody />
      </Grabbable>
      <Grabbable
        id="hero-shell"
        transform={{
          position: { x: -3.5, y: shellY + 0.06, z: 20 },
          rotation: { x: 0, y: 1.9, z: 0 },
        }}
      >
        <HeroShellGeometry />
      </Grabbable>

      {/* ========== 案内とスポーン ========== */}
      <SignBoard />
      <group position={[0, spawnY + 0.4, 19]} rotation={[0, Math.PI, 0]}>
        <SpawnPoint />
      </group>
    </group>
  )
}
