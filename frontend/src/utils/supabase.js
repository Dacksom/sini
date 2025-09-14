import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Database types
export const TABLES = {
  CONVERSATIONS: 'conversations',
  MESSAGES: 'messages',
  AI_RESPONSES: 'ai_responses',
  WEBHOOK_LOGS: 'webhook_logs'
}

// Helper functions
export const getConversations = async () => {
  const { data, error } = await supabase
    .from(TABLES.CONVERSATIONS)
    .select('*')
    .order('last_message_at', { ascending: false })
  
  if (error) throw error
  return data
}

export const getMessages = async (conversationId) => {
  const { data, error } = await supabase
    .from(TABLES.MESSAGES)
    .select('*')
    .eq('conversation_id', conversationId)
    .order('timestamp', { ascending: true })
  
  if (error) throw error
  return data
}

export const sendMessage = async (conversationId, content, direction = 'outbound') => {
  const { data, error } = await supabase
    .from(TABLES.MESSAGES)
    .insert({
      conversation_id: conversationId,
      content,
      direction,
      message_type: 'text',
      timestamp: new Date().toISOString(),
      status: 'sent'
    })
    .select()
    .single()
  
  if (error) throw error
  return data
}

export const updateMessageStatus = async (messageId, status) => {
  const { data, error } = await supabase
    .from(TABLES.MESSAGES)
    .update({ status })
    .eq('id', messageId)
    .select()
    .single()
  
  if (error) throw error
  return data
}

export const subscribeToMessages = (conversationId, callback) => {
  return supabase
    .channel(`messages:${conversationId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: TABLES.MESSAGES,
        filter: `conversation_id=eq.${conversationId}`
      },
      callback
    )
    .subscribe()
}

export const subscribeToConversations = (callback) => {
  return supabase
    .channel('conversations')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: TABLES.CONVERSATIONS
      },
      callback
    )
    .subscribe()
}

