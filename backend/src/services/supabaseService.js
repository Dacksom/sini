const { createClient } = require('@supabase/supabase-js')

class SupabaseService {
  constructor() {
    this.supabase = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_SERVICE_KEY
    )
  }

  // Conversation methods
  async findOrCreateConversation(phoneNumber, contactName = null) {
    try {
      // Try to find existing conversation
      const { data: existingConversation, error: findError } = await this.supabase
        .from('conversations')
        .select('*')
        .eq('phone_number', phoneNumber)
        .single()

      if (existingConversation && !findError) {
        return existingConversation
      }

      // Create new conversation if not found
      const { data: newConversation, error: createError } = await this.supabase
        .from('conversations')
        .insert({
          phone_number: phoneNumber,
          contact_name: contactName,
          status: 'active',
          last_message_at: new Date().toISOString()
        })
        .select()
        .single()

      if (createError) {
        throw createError
      }

      console.log(`✅ Created new conversation for ${phoneNumber}`)
      return newConversation
    } catch (error) {
      console.error('❌ Error finding/creating conversation:', error)
      throw error
    }
  }

  async getConversations() {
    try {
      const { data, error } = await this.supabase
        .from('conversations')
        .select(`
          *,
          messages(count),
          ai_responses(count)
        `)
        .order('last_message_at', { ascending: false })

      if (error) throw error
      return data
    } catch (error) {
      console.error('❌ Error getting conversations:', error)
      throw error
    }
  }

  async getConversation(conversationId) {
    try {
      const { data, error } = await this.supabase
        .from('conversations')
        .select('*')
        .eq('id', conversationId)
        .single()

      if (error) throw error
      return data
    } catch (error) {
      console.error('❌ Error getting conversation:', error)
      throw error
    }
  }

  async updateConversationLastMessage(conversationId, lastMessage, lastMessageStatus) {
    try {
      const { error } = await this.supabase
        .from('conversations')
        .update({
          last_message: lastMessage,
          last_message_status: lastMessageStatus,
          last_message_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .eq('id', conversationId)

      if (error) throw error
    } catch (error) {
      console.error('❌ Error updating conversation last message:', error)
      throw error
    }
  }

  async updateConversationStatus(conversationId, status) {
    try {
      const { error } = await this.supabase
        .from('conversations')
        .update({
          status: status,
          updated_at: new Date().toISOString()
        })
        .eq('id', conversationId)

      if (error) throw error
    } catch (error) {
      console.error('❌ Error updating conversation status:', error)
      throw error
    }
  }

  // Message methods
  async saveMessage(messageData) {
    try {
      const { data, error } = await this.supabase
        .from('messages')
        .insert(messageData)
        .select()
        .single()

      if (error) throw error
      return data
    } catch (error) {
      console.error('❌ Error saving message:', error)
      throw error
    }
  }

  async getMessages(conversationId) {
    try {
      const { data, error } = await this.supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .order('timestamp', { ascending: true })

      if (error) throw error
      return data
    } catch (error) {
      console.error('❌ Error getting messages:', error)
      throw error
    }
  }

  async getConversationMessages(conversationId, limit = 50) {
    try {
      const { data, error } = await this.supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .order('timestamp', { ascending: false })
        .limit(limit)

      if (error) throw error
      return data.reverse() // Return in chronological order
    } catch (error) {
      console.error('❌ Error getting conversation messages:', error)
      throw error
    }
  }

  async updateMessageStatus(messageId, status) {
    try {
      const { error } = await this.supabase
        .from('messages')
        .update({ status: status })
        .eq('message_id', messageId)

      if (error) throw error
    } catch (error) {
      console.error('❌ Error updating message status:', error)
      throw error
    }
  }

  async getMessage(messageId) {
    try {
      const { data, error } = await this.supabase
        .from('messages')
        .select('*')
        .eq('id', messageId)
        .single()

      if (error) throw error
      return data
    } catch (error) {
      console.error('❌ Error getting message:', error)
      throw error
    }
  }

  // AI Response methods
  async saveAIResponse(aiResponseData) {
    try {
      const { data, error } = await this.supabase
        .from('ai_responses')
        .insert(aiResponseData)
        .select()
        .single()

      if (error) throw error
      return data
    } catch (error) {
      console.error('❌ Error saving AI response:', error)
      throw error
    }
  }

  async getAIResponses(conversationId) {
    try {
      const { data, error } = await this.supabase
        .from('ai_responses')
        .select(`
          *,
          messages!inner(conversation_id)
        `)
        .eq('messages.conversation_id', conversationId)
        .order('created_at', { ascending: false })

      if (error) throw error
      return data
    } catch (error) {
      console.error('❌ Error getting AI responses:', error)
      throw error
    }
  }

  async getAIStats() {
    try {
      const { data, error } = await this.supabase
        .from('ai_responses')
        .select('model_used, tokens_used, response_time_ms, created_at')

      if (error) throw error

      // Calculate stats
      const stats = {
        totalResponses: data.length,
        totalTokens: data.reduce((sum, r) => sum + (r.tokens_used || 0), 0),
        averageResponseTime: data.reduce((sum, r) => sum + (r.response_time_ms || 0), 0) / data.length,
        modelsUsed: [...new Set(data.map(r => r.model_used))],
        responsesByModel: {}
      }

      // Group by model
      data.forEach(response => {
        const model = response.model_used || 'unknown'
        stats.responsesByModel[model] = (stats.responsesByModel[model] || 0) + 1
      })

      return stats
    } catch (error) {
      console.error('❌ Error getting AI stats:', error)
      throw error
    }
  }

  // Webhook logging
  async logWebhook(eventType, payload) {
    try {
      const { error } = await this.supabase
        .from('webhook_logs')
        .insert({
          event_type: eventType,
          payload: payload,
          processed: false,
          created_at: new Date().toISOString()
        })

      if (error) throw error
    } catch (error) {
      console.error('❌ Error logging webhook:', error)
      // Don't throw here as webhook logging shouldn't break the main flow
    }
  }

  async markWebhookProcessed(webhookId) {
    try {
      const { error } = await this.supabase
        .from('webhook_logs')
        .update({ processed: true })
        .eq('id', webhookId)

      if (error) throw error
    } catch (error) {
      console.error('❌ Error marking webhook as processed:', error)
    }
  }

  // Analytics methods
  async getConversationStats() {
    try {
      const { data, error } = await this.supabase
        .from('conversations')
        .select('status, created_at, last_message_at')

      if (error) throw error

      const stats = {
        total: data.length,
        active: data.filter(c => c.status === 'active').length,
        paused: data.filter(c => c.status === 'paused').length,
        archived: data.filter(c => c.status === 'archived').length,
        today: data.filter(c => {
          const today = new Date().toDateString()
          return new Date(c.created_at).toDateString() === today
        }).length
      }

      return stats
    } catch (error) {
      console.error('❌ Error getting conversation stats:', error)
      throw error
    }
  }

  async getMessageStats() {
    try {
      const { data, error } = await this.supabase
        .from('messages')
        .select('direction, is_ai_response, created_at')

      if (error) throw error

      const stats = {
        total: data.length,
        inbound: data.filter(m => m.direction === 'inbound').length,
        outbound: data.filter(m => m.direction === 'outbound').length,
        aiResponses: data.filter(m => m.is_ai_response).length,
        today: data.filter(m => {
          const today = new Date().toDateString()
          return new Date(m.created_at).toDateString() === today
        }).length
      }

      return stats
    } catch (error) {
      console.error('❌ Error getting message stats:', error)
      throw error
    }
  }
}

module.exports = new SupabaseService()

