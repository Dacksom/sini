import React, { useState, useEffect } from 'react'
import { MessageCircle, Users, Bot, Activity } from 'lucide-react'
import ConversationList from '../components/ConversationList'
import ChatInterface from '../components/ChatInterface'
import { getConversations, subscribeToConversations } from '../utils/supabase'

const Dashboard = () => {
  const [conversations, setConversations] = useState([])
  const [selectedConversation, setSelectedConversation] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [stats, setStats] = useState({
    totalConversations: 0,
    activeConversations: 0,
    totalMessages: 0,
    aiResponses: 0
  })

  useEffect(() => {
    loadConversations()
    
    // Subscribe to real-time updates
    const subscription = subscribeToConversations((payload) => {
      console.log('Conversation update:', payload)
      loadConversations() // Reload conversations on update
    })

    return () => {
      subscription.unsubscribe()
    }
  }, [])

  const loadConversations = async () => {
    try {
      setIsLoading(true)
      const conversationsData = await getConversations()
      setConversations(conversationsData)
      
      // Calculate stats
      const activeConversations = conversationsData.filter(c => c.status === 'active').length
      const totalMessages = conversationsData.reduce((sum, c) => sum + (c.message_count || 0), 0)
      const aiResponses = conversationsData.reduce((sum, c) => sum + (c.ai_response_count || 0), 0)
      
      setStats({
        totalConversations: conversationsData.length,
        activeConversations,
        totalMessages,
        aiResponses
      })
    } catch (error) {
      console.error('Error loading conversations:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSelectConversation = (conversation) => {
    setSelectedConversation(conversation)
  }

  const handleSendMessage = () => {
    // Refresh conversations after sending a message
    loadConversations()
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-whatsapp-green mx-auto mb-4"></div>
          <p className="text-gray-600">Cargando dashboard...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-whatsapp-green rounded-lg flex items-center justify-center">
                <MessageCircle className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">WhatsApp AI Chatbot</h1>
                <p className="text-sm text-gray-500">Gestiona tus conversaciones con IA</p>
              </div>
            </div>
            
            {/* Stats */}
            <div className="flex items-center space-x-6">
              <div className="text-center">
                <div className="text-2xl font-bold text-gray-900">{stats.totalConversations}</div>
                <div className="text-sm text-gray-500">Conversaciones</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">{stats.activeConversations}</div>
                <div className="text-sm text-gray-500">Activas</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">{stats.totalMessages}</div>
                <div className="text-sm text-gray-500">Mensajes</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600">{stats.aiResponses}</div>
                <div className="text-sm text-gray-500">Respuestas IA</div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 h-[calc(100vh-200px)] flex">
          {/* Conversations Sidebar */}
          <ConversationList
            conversations={conversations}
            onSelectConversation={handleSelectConversation}
            selectedConversationId={selectedConversation?.id}
          />
          
          {/* Chat Interface */}
          <ChatInterface
            conversation={selectedConversation}
            onSendMessage={handleSendMessage}
          />
        </div>
      </div>
    </div>
  )
}

export default Dashboard

