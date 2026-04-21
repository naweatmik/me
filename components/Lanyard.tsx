'use client'

import { useState, useEffect, ComponentType } from 'react'

const Placeholder = () => (
  <div style={{ width: '100vw', height: '100vh', background: '#000' }} />
)

export default function Lanyard() {
  const [Canvas, setCanvas] = useState<ComponentType | null>(null)

  useEffect(() => {
    // Only runs on the client — Three.js never touches SSR
    import('./LanyardCanvas').then(mod => {
      setCanvas(() => mod.default)
    })
  }, [])

  if (!Canvas) return <Placeholder />
  return <Canvas />
}
