'use client'
import { useEffect, useState } from 'react'
import { api } from '../lib/eden-api'

export function useApiStatus(): 'checking' | 'online' | 'offline' {
  const [status, setStatus] = useState<'checking' | 'online' | 'offline'>('checking')
  useEffect(() => {
    api.health.get().then(
      ({ error }) => setStatus(error ? 'offline' : 'online'),
      () => setStatus('offline'),
    )
  }, [])
  return status
}
