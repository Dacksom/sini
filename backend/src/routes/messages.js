const express = require('express')
const router = express.Router()
const whatsappService = require('../services/whatsappService')
const supabaseService = require('../services/supabaseService')

// Get messages for a conversation
router.get('/:conversationId', async (req, res) => {
  try {
    const { conversationId } = req.params
    const { limit = 50, offset = 0 } = req.query

    const messages = await supabaseService.getMessages(conversationId)
    
    res.json({
      success: true,
      data: messages,
      count: messages.length
    })
  } catch (error) {
    console.error('Error getting messages:', error)
    res.status(500).json({
      success: false,
      error: 'Failed to get messages'
    })
  }
})

// Send a message
router.post('/', async (req, res) => {
  try {
    const { conversationId, content, messageType = 'text' } = req.body

    if (!conversationId || !content) {
      return res.status(400).json({
        success: false,
        error: 'conversationId and content are required'
      })
    }

    // Get conversation details
    const conversation = await supabaseService.getConversation(conversationId)
    if (!conversation) {
      return res.status(404).json({
        success: false,
        error: 'Conversation not found'
      })
    }

    // Send message via WhatsApp
    const whatsappResponse = await whatsappService.sendMessage(
      conversation.phone_number,
      content,
      messageType
    )

    if (!whatsappResponse.success) {
      return res.status(500).json({
        success: false,
        error: 'Failed to send message via WhatsApp',
        details: whatsappResponse.error
      })
    }

    // Save message to database
    const savedMessage = await supabaseService.saveMessage({
      conversation_id: conversationId,
      message_id: whatsappResponse.messageId,
      direction: 'outbound',
      content: content,
      message_type: messageType,
      timestamp: new Date().toISOString(),
      status: 'sent',
      is_ai_response: false
    })

    // Update conversation last message
    await supabaseService.updateConversationLastMessage(
      conversationId,
      content,
      'sent'
    )

    // Emit real-time update
    const io = req.app.get('io')
    io.to(`conversation-${conversationId}`).emit('new-message', savedMessage)

    res.json({
      success: true,
      data: savedMessage,
      whatsappResponse: whatsappResponse.data
    })
  } catch (error) {
    console.error('Error sending message:', error)
    res.status(500).json({
      success: false,
      error: 'Failed to send message'
    })
  }
})

// Mark message as read
router.patch('/:messageId/read', async (req, res) => {
  try {
    const { messageId } = req.params

    // Get message details
    const message = await supabaseService.getMessage(messageId)
    if (!message) {
      return res.status(404).json({
        success: false,
        error: 'Message not found'
      })
    }

    // Mark as read via WhatsApp API
    const whatsappResponse = await whatsappService.markAsRead(message.message_id)

    if (whatsappResponse.success) {
      // Update status in database
      await supabaseService.updateMessageStatus(message.message_id, 'read')
    }

    res.json({
      success: true,
      data: { messageId, status: 'read' }
    })
  } catch (error) {
    console.error('Error marking message as read:', error)
    res.status(500).json({
      success: false,
      error: 'Failed to mark message as read'
    })
  }
})

// Get message statistics
router.get('/stats/overview', async (req, res) => {
  try {
    const stats = await supabaseService.getMessageStats()
    
    res.json({
      success: true,
      data: stats
    })
  } catch (error) {
    console.error('Error getting message stats:', error)
    res.status(500).json({
      success: false,
      error: 'Failed to get message statistics'
    })
  }
})

// Get AI response statistics
router.get('/stats/ai', async (req, res) => {
  try {
    const stats = await supabaseService.getAIStats()
    
    res.json({
      success: true,
      data: stats
    })
  } catch (error) {
    console.error('Error getting AI stats:', error)
    res.status(500).json({
      success: false,
      error: 'Failed to get AI statistics'
    })
  }
})

// Get messages by date range
router.get('/stats/date-range', async (req, res) => {
  try {
    const { startDate, endDate, conversationId } = req.query

    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        error: 'startDate and endDate are required'
      })
    }

    // This would require additional implementation in supabaseService
    // For now, return a placeholder response
    res.json({
      success: true,
      data: {
        startDate,
        endDate,
        conversationId,
        messageCount: 0,
        note: 'Date range filtering not yet implemented'
      }
    })
  } catch (error) {
    console.error('Error getting messages by date range:', error)
    res.status(500).json({
      success: false,
      error: 'Failed to get messages by date range'
    })
  }
})

module.exports = router

