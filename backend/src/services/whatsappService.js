const axios = require('axios')

class WhatsAppService {
  constructor() {
    this.token = process.env.WHATSAPP_TOKEN
    this.phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID
    this.apiUrl = process.env.WHATSAPP_API_URL || 'https://graph.facebook.com/v18.0'
  }

  async sendMessage(to, message, messageType = 'text') {
    try {
      const payload = {
        messaging_product: 'whatsapp',
        to: to,
        type: messageType,
        [messageType]: this.buildMessageContent(message, messageType)
      }

      const response = await axios.post(
        `${this.apiUrl}/${this.phoneNumberId}/messages`,
        payload,
        {
          headers: {
            'Authorization': `Bearer ${this.token}`,
            'Content-Type': 'application/json'
          }
        }
      )

      return {
        success: true,
        messageId: response.data.messages[0].id,
        data: response.data
      }
    } catch (error) {
      console.error('Error sending WhatsApp message:', error.response?.data || error.message)
      return {
        success: false,
        error: error.response?.data || error.message
      }
    }
  }

  buildMessageContent(message, messageType) {
    switch (messageType) {
      case 'text':
        return { body: message }
      case 'image':
        return {
          link: message,
          caption: ''
        }
      case 'document':
        return {
          link: message,
          filename: 'document.pdf'
        }
      case 'template':
        return {
          name: message.templateName,
          language: { code: message.language || 'es' },
          components: message.components || []
        }
      default:
        return { body: message }
    }
  }

  async markAsRead(messageId) {
    try {
      const payload = {
        messaging_product: 'whatsapp',
        status: 'read',
        message_id: messageId
      }

      await axios.post(
        `${this.apiUrl}/${this.phoneNumberId}/messages`,
        payload,
        {
          headers: {
            'Authorization': `Bearer ${this.token}`,
            'Content-Type': 'application/json'
          }
        }
      )

      return { success: true }
    } catch (error) {
      console.error('Error marking message as read:', error.response?.data || error.message)
      return {
        success: false,
        error: error.response?.data || error.message
      }
    }
  }

  async getMediaUrl(mediaId) {
    try {
      const response = await axios.get(
        `${this.apiUrl}/${mediaId}`,
        {
          headers: {
            'Authorization': `Bearer ${this.token}`
          }
        }
      )

      return {
        success: true,
        url: response.data.url
      }
    } catch (error) {
      console.error('Error getting media URL:', error.response?.data || error.message)
      return {
        success: false,
        error: error.response?.data || error.message
      }
    }
  }

  async downloadMedia(mediaUrl) {
    try {
      const response = await axios.get(mediaUrl, {
        headers: {
          'Authorization': `Bearer ${this.token}`
        },
        responseType: 'stream'
      })

      return {
        success: true,
        stream: response.data
      }
    } catch (error) {
      console.error('Error downloading media:', error.response?.data || error.message)
      return {
        success: false,
        error: error.response?.data || error.message
      }
    }
  }

  parseWebhookPayload(payload) {
    try {
      const entry = payload.entry?.[0]
      const changes = entry?.changes?.[0]
      const value = changes?.value

      if (!value) {
        return { success: false, error: 'Invalid webhook payload' }
      }

      const messages = value.messages || []
      const statuses = value.statuses || []

      return {
        success: true,
        messages: messages.map(msg => this.parseMessage(msg)),
        statuses: statuses.map(status => this.parseStatus(status)),
        contacts: value.contacts || []
      }
    } catch (error) {
      console.error('Error parsing webhook payload:', error)
      return {
        success: false,
        error: error.message
      }
    }
  }

  parseMessage(message) {
    return {
      id: message.id,
      from: message.from,
      timestamp: message.timestamp,
      type: message.type,
      text: message.text?.body || '',
      image: message.image,
      document: message.document,
      audio: message.audio,
      video: message.video,
      context: message.context
    }
  }

  parseStatus(status) {
    return {
      id: status.id,
      status: status.status,
      timestamp: status.timestamp,
      recipient_id: status.recipient_id,
      conversation: status.conversation,
      pricing: status.pricing
    }
  }

  verifyWebhook(mode, token, challenge) {
    const verifyToken = process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN
    
    if (mode === 'subscribe' && token === verifyToken) {
      return challenge
    }
    
    return null
  }
}

module.exports = new WhatsAppService()

