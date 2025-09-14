import React from 'react'
import { Check, CheckCheck, Clock, Bot, User } from 'lucide-react'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'

const MessageBubble = ({ message, isOwn, showAvatar = true }) => {
  const getStatusIcon = (status) => {
    switch (status) {
      case 'sent':
        return <Check className="w-4 h-4 text-gray-400" />
      case 'delivered':
        return <CheckCheck className="w-4 h-4 text-gray-400" />
      case 'read':
        return <CheckCheck className="w-4 h-4 text-blue-500" />
      default:
        return <Clock className="w-4 h-4 text-gray-400" />
    }
  }

  const getMessageTypeIcon = (type) => {
    switch (type) {
      case 'image':
        return '🖼️'
      case 'document':
        return '📄'
      case 'audio':
        return '🎵'
      case 'video':
        return '🎥'
      default:
        return null
    }
  }

  return (
    <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'} mb-4`}>
      <div className={`flex max-w-xs lg:max-w-md ${isOwn ? 'flex-row-reverse' : 'flex-row'} items-end space-x-2`}>
        {/* Avatar */}
        {showAvatar && !isOwn && (
          <div className="w-8 h-8 bg-whatsapp-green rounded-full flex items-center justify-center text-white text-sm font-semibold flex-shrink-0">
            {message.is_ai_response ? (
              <Bot className="w-4 h-4" />
            ) : (
              <User className="w-4 h-4" />
            )}
          </div>
        )}

        {/* Message Bubble */}
        <div className={`relative px-4 py-2 rounded-lg ${
          isOwn 
            ? 'bg-whatsapp-green text-white' 
            : 'bg-white border border-gray-200 text-gray-800'
        }`}>
          {/* Message Type Icon */}
          {getMessageTypeIcon(message.message_type) && (
            <div className="mb-1">
              {getMessageTypeIcon(message.message_type)}
            </div>
          )}

          {/* Message Content */}
          <p className="text-sm whitespace-pre-wrap break-words">
            {message.content}
          </p>

          {/* Media URL */}
          {message.media_url && (
            <div className="mt-2">
              {message.message_type === 'image' ? (
                <img 
                  src={message.media_url} 
                  alt="Imagen" 
                  className="max-w-full h-auto rounded"
                />
              ) : (
                <a 
                  href={message.media_url} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-blue-500 hover:text-blue-700 underline"
                >
                  Ver archivo
                </a>
              )}
            </div>
          )}

          {/* AI Response Badge */}
          {message.is_ai_response && (
            <div className="mt-1">
              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                <Bot className="w-3 h-3 mr-1" />
                IA
              </span>
            </div>
          )}
        </div>

        {/* Status and Time */}
        <div className={`flex flex-col items-end space-y-1 ${isOwn ? 'items-end' : 'items-start'}`}>
          <div className="flex items-center space-x-1">
            {isOwn && getStatusIcon(message.status)}
            <span className="text-xs text-gray-500">
              {format(new Date(message.timestamp), 'HH:mm', { locale: es })}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

export default MessageBubble

