import '../styles/globals.css'
import { useEffect } from 'react'
import { io } from 'socket.io-client'

function MyApp({ Component, pageProps }) {
  useEffect(() => {
    // Initialize socket connection
    const socket = io(process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3001')
    
    socket.on('connect', () => {
      console.log('Connected to server')
    })
    
    socket.on('disconnect', () => {
      console.log('Disconnected from server')
    })
    
    // Cleanup on unmount
    return () => {
      socket.disconnect()
    }
  }, [])

  return <Component {...pageProps} />
}

export default MyApp

