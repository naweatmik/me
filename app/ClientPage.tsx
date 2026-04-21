'use client'

import dynamic from 'next/dynamic'

const Lanyard = dynamic(() => import('@/components/Lanyard'), {
  ssr: false,
  loading: () => <div style={{ width: '100vw', height: '100vh', background: '#000' }} />,
})

export default function ClientPage() {
  return <Lanyard />
}
