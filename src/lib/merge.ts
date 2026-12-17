import { BufferGeometry, Float32BufferAttribute } from 'three'

/**
 * 色付きジオメトリを 1 つに結合する（three/addons に頼らない簡易版）。
 * 入力はすべて index 付き・position/normal/color を持つこと。
 */
export const mergeColored = (geometries: BufferGeometry[]): BufferGeometry => {
  let vertexCount = 0
  let indexCount = 0
  for (const g of geometries) {
    vertexCount += g.attributes.position.count
    indexCount += g.index ? g.index.count : g.attributes.position.count
  }
  const position = new Float32Array(vertexCount * 3)
  const normal = new Float32Array(vertexCount * 3)
  const color = new Float32Array(vertexCount * 3)
  const uv = new Float32Array(vertexCount * 2)
  const index = new Uint32Array(indexCount)
  let vOffset = 0
  let iOffset = 0
  for (const g of geometries) {
    const p = g.attributes.position
    const n = g.attributes.normal
    const c = g.attributes.color
    const u = g.attributes.uv
    position.set(p.array as Float32Array, vOffset * 3)
    if (n) normal.set(n.array as Float32Array, vOffset * 3)
    if (c) color.set(c.array as Float32Array, vOffset * 3)
    if (u) uv.set(u.array as Float32Array, vOffset * 2)
    if (g.index) {
      const idx = g.index.array
      for (let i = 0; i < idx.length; i++) index[iOffset + i] = idx[i] + vOffset
      iOffset += idx.length
    } else {
      for (let i = 0; i < p.count; i++) index[iOffset + i] = vOffset + i
      iOffset += p.count
    }
    vOffset += p.count
  }
  const out = new BufferGeometry()
  out.setAttribute('position', new Float32BufferAttribute(position, 3))
  out.setAttribute('normal', new Float32BufferAttribute(normal, 3))
  out.setAttribute('color', new Float32BufferAttribute(color, 3))
  out.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  out.setIndex(Array.from(index))
  return out
}

/** 全頂点に単色を塗る */
export const paint = (
  geometry: BufferGeometry,
  rgb: [number, number, number],
): BufferGeometry => {
  const count = geometry.attributes.position.count
  const color = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    color[i * 3] = rgb[0]
    color[i * 3 + 1] = rgb[1]
    color[i * 3 + 2] = rgb[2]
  }
  geometry.setAttribute('color', new Float32BufferAttribute(color, 3))
  return geometry
}
