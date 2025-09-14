const express = require('express')
const router = express.Router()
const whatsappService = require('../services/whatsappService')
const aiService = require('../services/aiService')
const supabaseService = require('../services/supabaseService')

// WhatsApp webhook verification
router.get('/whatsapp', (req, res) => {
  const mode = req.query['hub.mode']
  const token = req.query['hub.verify_token']
  const challenge = req.query['hub.challenge']

  const verificationResult = whatsappService.verifyWebhook(mode, token, challenge)
  
  if (verificationResult) {
    console.log('✅ WhatsApp webhook verified successfully')
    res.status(200).send(challenge)
  } else {
    console.log('❌ WhatsApp webhook verification failed')
    res.status(403).json({ error: 'Verification failed' })
  }
})

// WhatsApp webhook for receiving messages
router.post('/whatsapp', async (req, res) => {
  try {
    console.log('📨 Received WhatsApp webhook:', JSON.stringify(req.body, null, 2))
    
    const parsedData = whatsappService.parseWebhookPayload(req.body)
    
    if (!parsedData.success) {
      console.error('❌ Failed to parse webhook payload:', parsedData.error)
      return res.status(400).json({ error: parsedData.error })
    }

    // Log webhook for debugging
    await supabaseService.logWebhook('whatsapp_message', req.body)

    // Process incoming messages
    for (const message of parsedData.messages) {
      await processIncomingMessage(message, parsedData.contacts)
    }

    // Process message statuses
    for (const status of parsedData.statuses) {
      await processMessageStatus(status)
    }

    res.status(200).json({ status: 'success' })
  } catch (error) {
    console.error('❌ Error processing webhook:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

async function processIncomingMessage(message, contacts) {
  try {
    console.log(`📱 Processing message from ${message.from}: ${message.text}`)
    
    // Find or create conversation
    const conversation = await supabaseService.findOrCreateConversation(
      message.from,
      contacts.find(c => c.wa_id === message.from)?.profile?.name
    )

    // Save incoming message
    const savedMessage = await supabaseService.saveMessage({
      conversation_id: conversation.id,
      message_id: message.id,
      direction: 'inbound',
      content: message.text,
      message_type: message.type,
      media_url: message.image?.id || message.document?.id || message.audio?.id || message.video?.id,
      timestamp: new Date(parseInt(message.timestamp) * 1000).toISOString(),
      status: 'received'
    })

    // Update conversation last message
    await supabaseService.updateConversationLastMessage(conversation.id, message.text, 'received')

    // Emit real-time update
    const io = require('../app').io
    io.to(`conversation-${conversation.id}`).emit('new-message', savedMessage)

    // Check if AI should respond
    if (process.env.AI_RESPONSE_ENABLED === 'true' && message.text) {
      const shouldRespond = await aiService.shouldRespondToMessage(message.text, [])
      
      if (shouldRespond) {
        // Get conversation history for context
        const conversationHistory = await supabaseService.getConversationMessages(conversation.id)
        
        // Generate AI response
        const aiResponse = await aiService.generateResponse(
          message.text,
          conversationHistory,
          {
            contactName: conversation.contact_name,
            phoneNumber: conversation.phone_number,
            status: conversation.status
          }
        )

        if (aiResponse.success) {
          // Send AI response via WhatsApp
          const whatsappResponse = await whatsappService.sendMessage(
            message.from,
            aiResponse.content
          )

          if (whatsappResponse.success) {
            // Save AI response to database
            const aiMessage = await supabaseService.saveMessage({
              conversation_id: conversation.id,
              message_id: whatsappResponse.messageId,
              direction: 'outbound',
              content: aiResponse.content,
              message_type: 'text',
              timestamp: new Date().toISOString(),
              status: 'sent',
              is_ai_response: true
            })

            // Save AI response metadata
            await supabaseService.saveAIResponse({
              message_id: aiMessage.id,
              prompt_used: message.text,
              response_content: aiResponse.content,
              model_used: aiResponse.model,
              tokens_used: aiResponse.tokens,
              response_time_ms: aiResponse.responseTime
            })

            // Update conversation
            await supabaseService.updateConversationLastMessage(conversation.id, aiResponse.content, 'sent')

            // Emit real-time update
            io.to(`conversation-${conversation.id}`).emit('new-message', aiMessage)

            console.log(`🤖 AI response sent to ${message.from}: ${aiResponse.content}`)
          } else {
            console.error('❌ Failed to send AI response via WhatsApp:', whatsappResponse.error)
          }
        } else {
          console.error('❌ Failed to generate AI response:', aiResponse.error)
        }
      }
    }

    console.log(`✅ Message processed successfully for conversation ${conversation.id}`)
  } catch (error) {
    console.error('❌ Error processing incoming message:', error)
  }
}

async function processMessageStatus(status) {
  try {
    console.log(`📊 Processing message status: ${status.id} - ${status.status}`)
    
    // Update message status in database
    await supabaseService.updateMessageStatus(status.id, status.status)
    
    // Emit real-time update
    const io = require('../app').io
    io.emit('message-status-update', {
      messageId: status.id,
      status: status.status,
      timestamp: new Date(parseInt(status.timestamp) * 1000).toISOString()
    })

    console.log(`✅ Message status updated: ${status.id} - ${status.status}`)
  } catch (error) {
    console.error('❌ Error processing message status:', error)
  }
}

module.exports = router

