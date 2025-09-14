import { useEffect } from 'react'
import { useRouter } from 'next/router'
import { MessageCircle, Bot, Users, Activity } from 'lucide-react'

export default function Home() {
  const router = useRouter()

  useEffect(() => {
    // Redirect to dashboard after a short delay
    const timer = setTimeout(() => {
      router.push('/dashboard')
    }, 2000)

    return () => clearTimeout(timer)
  }, [router])

  return (
    <div className="min-h-screen bg-gradient-to-br from-whatsapp-green to-whatsapp-dark flex items-center justify-center">
      <div className="text-center text-white">
        <div className="mb-8">
          <MessageCircle className="w-24 h-24 mx-auto mb-4 animate-pulse" />
          <h1 className="text-4xl font-bold mb-2">WhatsApp AI Chatbot</h1>
          <p className="text-xl opacity-90">Gestiona tus conversaciones con inteligencia artificial</p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto mb-8">
          <div className="bg-white bg-opacity-10 backdrop-blur-sm rounded-lg p-6">
            <Bot className="w-12 h-12 mx-auto mb-3" />
            <h3 className="text-lg font-semibold mb-2">Respuestas Automáticas</h3>
            <p className="text-sm opacity-80">IA que responde automáticamente a tus clientes</p>
          </div>
          
          <div className="bg-white bg-opacity-10 backdrop-blur-sm rounded-lg p-6">
            <Users className="w-12 h-12 mx-auto mb-3" />
            <h3 className="text-lg font-semibold mb-2">Gestión de Conversaciones</h3>
            <p className="text-sm opacity-80">Organiza y gestiona todas tus conversaciones</p>
          </div>
          
          <div className="bg-white bg-opacity-10 backdrop-blur-sm rounded-lg p-6">
            <Activity className="w-12 h-12 mx-auto mb-3" />
            <h3 className="text-lg font-semibold mb-2">Analytics en Tiempo Real</h3>
            <p className="text-sm opacity-80">Métricas y estadísticas de tus conversaciones</p>
          </div>
        </div>
        
        <div className="text-sm opacity-70">
          <p>Redirigiendo al dashboard...</p>
          <div className="mt-2">
            <div className="inline-block animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
          </div>
        </div>
      </div>
    </div>
  )
}

