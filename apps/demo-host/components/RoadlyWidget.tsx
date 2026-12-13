'use client'

import Script from 'next/script'
import { useEffect, useState } from 'react'

const widgetUrl = process.env.NEXT_PUBLIC_ROADLY_WIDGET_URL
const widgetKey = process.env.NEXT_PUBLIC_ROADLY_WIDGET_KEY

function getToken() {
  return fetch('/api/roadly-token').then((response) => {
    if (!response.ok) throw new Error(`Token request failed: ${response.status}`)
    return response.text()
  })
}

export function RoadlyWidget() {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (!ready || !widgetKey) return
    window.Roadly.init({ container: '#roadly', widgetKey, getToken })
    return () => window.Roadly.shutdown()
  }, [ready])

  if (!widgetUrl || !widgetKey) {
    return (
      <p className="notice">
        Set NEXT_PUBLIC_ROADLY_WIDGET_URL and NEXT_PUBLIC_ROADLY_WIDGET_KEY in .env.local to load the widget.
      </p>
    )
  }

  return (
    <>
      <div id="roadly" />
      <Script src={widgetUrl} onReady={() => setReady(true)} />
    </>
  )
}
