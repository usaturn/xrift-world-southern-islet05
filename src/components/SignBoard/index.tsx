import { useMemo } from 'react'
import { CanvasTexture } from 'three'
import { Interactable, useTeleport } from '@xrift/world-components'
import { islandHeight } from '../../lib/island'

/**
 * 木の案内板。触れると丘の上の見晴らしへ移動する。
 * 文字は Canvas に描くため、外部フォントを読み込まない。
 */
const makeBoardTexture = () => {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 512
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  ctx.fillStyle = '#8a6844'
  ctx.fillRect(0, 0, 1024, 512)
  ctx.strokeStyle = 'rgba(60,38,18,0.55)'
  ctx.lineWidth = 6
  for (let y = 64; y < 512; y += 64) {
    ctx.beginPath()
    ctx.moveTo(0, y + Math.sin(y) * 4)
    ctx.lineTo(1024, y + Math.cos(y * 0.7) * 4)
    ctx.stroke()
  }
  ctx.fillStyle = '#fff6dd'
  ctx.textAlign = 'center'
  ctx.font = 'bold 92px sans-serif'
  ctx.fillText('南の小島', 512, 150)
  ctx.font = '44px sans-serif'
  ctx.fillText('波打ち際を歩いてみよう', 512, 250)
  ctx.fillText('貝と瓶は拾えます', 512, 320)
  ctx.font = 'bold 48px sans-serif'
  ctx.fillStyle = '#ffe9a8'
  ctx.fillText('触れると見晴らしへ', 512, 430)
  const tex = new CanvasTexture(canvas)
  tex.anisotropy = 4
  return tex
}

export const SignBoard = () => {
  const { teleport } = useTeleport()
  const texture = useMemo(makeBoardTexture, [])
  const y = islandHeight(2.5, 17.5)
  return (
    <group position={[2.5, y, 17.5]} rotation={[0, Math.PI + 0.35, 0]}>
      {[-0.85, 0.85].map((x) => (
        <mesh key={x} position={[x, 0.75, 0]} castShadow>
          <cylinderGeometry args={[0.06, 0.075, 1.5, 8]} />
          <meshStandardMaterial color="#6e4f2e" roughness={0.95} />
        </mesh>
      ))}
      <Interactable
        id="signboard-viewpoint"
        onInteract={() => teleport({ position: [0, islandHeight(0, -5) + 1.2, -5], yaw: 180 })}
        interactionText="見晴らしへ移動"
      >
        <mesh position={[0, 1.45, 0]} castShadow>
          <boxGeometry args={[2.1, 1.05, 0.08]} />
          {texture ? (
            <meshStandardMaterial map={texture} roughness={0.9} />
          ) : (
            <meshStandardMaterial color="#8a6844" roughness={0.9} />
          )}
        </mesh>
      </Interactable>
    </group>
  )
}
