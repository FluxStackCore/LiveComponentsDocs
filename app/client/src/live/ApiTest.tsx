'use client'
import { useState } from 'react'
import { api } from '../lib/eden-api'
import { ApiTestPage } from '../pages/ApiTestPage'

export function ApiTest() {
  const [apiResponse, setApiResponse] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const testHealthCheck = async () => {
    setIsLoading(true)
    try {
      const { data, error } = await api.health.get()
      setApiResponse(JSON.stringify(error ?? data, null, 2))
    } catch (e) {
      setApiResponse(`Error: ${e}`)
    }
    setIsLoading(false)
  }

  const testGetUsers = async () => {
    setIsLoading(true)
    try {
      const { data, error } = await api.users.get()
      setApiResponse(JSON.stringify(error ?? data, null, 2))
    } catch (e) {
      setApiResponse(`Error: ${e}`)
    }
    setIsLoading(false)
  }

  const testCreateUser = async () => {
    setIsLoading(true)
    try {
      const { data, error } = await api.users.post({
        name: `Test User ${Date.now()}`,
        email: `test${Date.now()}@example.com`,
      })
      setApiResponse(JSON.stringify(error ?? data, null, 2))
    } catch (e) {
      setApiResponse(`Error: ${e}`)
    }
    setIsLoading(false)
  }

  return (
    <ApiTestPage
      apiResponse={apiResponse}
      isLoading={isLoading}
      onHealth={testHealthCheck}
      onGetUsers={testGetUsers}
      onCreateUser={testCreateUser}
    />
  )
}
