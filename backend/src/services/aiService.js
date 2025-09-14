const OpenAI = require('openai')
const Anthropic = require('@anthropic-ai/sdk')

class AIService {
  constructor() {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY
    })
    
    this.anthropic = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY
    })
    
    this.defaultModel = process.env.DEFAULT_AI_MODEL || 'gpt-4'
    this.maxLength = parseInt(process.env.MAX_AI_RESPONSE_LENGTH) || 1000
  }

  async generateResponse(message, conversationHistory = [], context = {}) {
    try {
      const startTime = Date.now()
      
      // Determine which AI service to use
      const useOpenAI = this.defaultModel.startsWith('gpt') || this.defaultModel.startsWith('o1')
      const useAnthropic = this.defaultModel.startsWith('claude')
      
      let response
      
      if (useOpenAI) {
        response = await this.generateOpenAIResponse(message, conversationHistory, context)
      } else if (useAnthropic) {
        response = await this.generateAnthropicResponse(message, conversationHistory, context)
      } else {
        throw new Error(`Unsupported AI model: ${this.defaultModel}`)
      }
      
      const responseTime = Date.now() - startTime
      
      return {
        success: true,
        content: response.content,
        model: this.defaultModel,
        responseTime,
        tokens: response.tokens || 0
      }
    } catch (error) {
      console.error('Error generating AI response:', error)
      return {
        success: false,
        error: error.message,
        content: 'Lo siento, no pude procesar tu mensaje en este momento. Por favor, intenta de nuevo.'
      }
    }
  }

  async generateOpenAIResponse(message, conversationHistory, context) {
    const systemPrompt = this.buildSystemPrompt(context)
    const messages = [
      { role: 'system', content: systemPrompt },
      ...this.formatConversationHistory(conversationHistory),
      { role: 'user', content: message }
    ]

    const completion = await this.openai.chat.completions.create({
      model: this.defaultModel,
      messages: messages,
      max_tokens: this.maxLength,
      temperature: 0.7,
      presence_penalty: 0.1,
      frequency_penalty: 0.1
    })

    return {
      content: completion.choices[0].message.content,
      tokens: completion.usage?.total_tokens || 0
    }
  }

  async generateAnthropicResponse(message, conversationHistory, context) {
    const systemPrompt = this.buildSystemPrompt(context)
    const messages = this.formatConversationHistoryForAnthropic(conversationHistory, message)

    const completion = await this.anthropic.messages.create({
      model: this.defaultModel,
      max_tokens: this.maxLength,
      system: systemPrompt,
      messages: messages
    })

    return {
      content: completion.content[0].text,
      tokens: completion.usage?.input_tokens + completion.usage?.output_tokens || 0
    }
  }

  buildSystemPrompt(context) {
    const basePrompt = `Eres un asistente de WhatsApp Business inteligente y útil. Tu objetivo es ayudar a los usuarios de manera amigable, profesional y eficiente.

Características importantes:
- Responde siempre en español (a menos que el usuario prefiera otro idioma)
- Sé conciso pero completo en tus respuestas
- Mantén un tono profesional pero amigable
- Si no sabes algo, admítelo y ofrece alternativas
- Para consultas complejas, sugiere contactar directamente
- Responde como si fueras un representante de la empresa

Contexto de la conversación:
- Cliente: ${context.contactName || 'Usuario'}
- Número: ${context.phoneNumber || 'No disponible'}
- Estado de conversación: ${context.status || 'activa'}`

    if (context.businessInfo) {
      return `${basePrompt}

Información de la empresa:
${context.businessInfo}`
    }

    return basePrompt
  }

  formatConversationHistory(history) {
    return history.slice(-10).map(msg => ({
      role: msg.direction === 'inbound' ? 'user' : 'assistant',
      content: msg.content
    }))
  }

  formatConversationHistoryForAnthropic(history, currentMessage) {
    const formatted = history.slice(-10).map(msg => ({
      role: msg.direction === 'inbound' ? 'user' : 'assistant',
      content: msg.content
    }))
    
    // Add current message
    formatted.push({
      role: 'user',
      content: currentMessage
    })
    
    return formatted
  }

  async shouldRespondToMessage(message, conversationHistory) {
    // Simple logic to determine if AI should respond
    // You can make this more sophisticated based on your needs
    
    const lastMessage = conversationHistory[conversationHistory.length - 1]
    
    // Don't respond if the last message was from AI
    if (lastMessage && lastMessage.direction === 'outbound' && lastMessage.is_ai_response) {
      return false
    }
    
    // Don't respond to very short messages
    if (message.length < 3) {
      return false
    }
    
    // Don't respond to certain keywords that indicate the user wants human help
    const humanKeywords = ['humano', 'persona', 'operador', 'agente', 'hablar con alguien']
    const messageLower = message.toLowerCase()
    
    if (humanKeywords.some(keyword => messageLower.includes(keyword))) {
      return false
    }
    
    return true
  }

  async generateQuickReply(message) {
    // Generate quick reply options based on the message
    const quickReplies = {
      greeting: ['Hola! ¿En qué puedo ayudarte?', '¡Hola! ¿Cómo estás?'],
      question: ['¿Necesitas más información?', '¿Te puedo ayudar con algo más?'],
      goodbye: ['¡Hasta luego!', '¡Que tengas un buen día!'],
      default: ['¿En qué más puedo ayudarte?', '¿Hay algo más que necesites?']
    }
    
    const messageLower = message.toLowerCase()
    
    if (messageLower.includes('hola') || messageLower.includes('buenos días') || messageLower.includes('buenas tardes')) {
      return quickReplies.greeting
    } else if (messageLower.includes('?')) {
      return quickReplies.question
    } else if (messageLower.includes('adiós') || messageLower.includes('hasta luego') || messageLower.includes('gracias')) {
      return quickReplies.goodbye
    }
    
    return quickReplies.default
  }
}

module.exports = new AIService()

