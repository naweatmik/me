'use client'

import { useState, useEffect, lazy, Suspense } from 'react'

const Lanyard = lazy(() => import('@/components/Lanyard'))

const Placeholder = () => (
  <div style={{ width: '100vw', height: '100vh', background: '#000' }} />
)

export default function LanyardPage() {
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  if (!mounted) return <Placeholder />

  return (
    <Suspense fallback={<Placeholder />}>
      <Lanyard />
    </Suspense>
  )
}
