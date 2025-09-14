const express = require('express')
const router = express.Router()
const supabaseService = require('../services/supabaseService')

// Get all conversations
router.get('/', async (req, res) => {
  try {
    const { status, limit = 50, offset = 0 } = req.query

    const conversations = await supabaseService.getConversations()
    
    // Filter by status if provided
    let filteredConversations = conversations
    if (status) {
      filteredConversations = conversations.filter(conv => conv.status === status)
    }

    // Apply pagination
    const paginatedConversations = filteredConversations.slice(
      parseInt(offset),
      parseInt(offset) + parseInt(limit)
    )

    res.json({
      success: true,
      data: paginatedConversations,
      pagination: {
        total: filteredConversations.length,
        limit: parseInt(limit),
        offset: parseInt(offset),
        hasMore: parseInt(offset) + parseInt(limit) < filteredConversations.length
      }
    })
  } catch (error) {
    console.error('Error getting conversations:', error)
    res.status(500).json({
      success: false,
      error: 'Failed to get conversations'
    })
  }
})

// Get a specific conversation
router.get('/:conversationId', async (req, res) => {
  try {
    const { conversationId } = req.params

    const conversation = await supabaseService.getConversation(conversationId)
    
    if (!conversation) {
      return res.status(404).json({
        success: false,
        error: 'Conversation not found'
      })
    }

    // Get messages for this conversation
    const messages = await supabaseService.getMessages(conversationId)
    
    // Get AI responses for this conversation
    const aiResponses = await supabaseService.getAIResponses(conversationId)

    res.json({
      success: true,
      data: {
        ...conversation,
        messages,
        aiResponses
      }
    })
  } catch (error) {
    console.error('Error getting conversation:', error)
    res.status(500).json({
      success: false,
      error: 'Failed to get conversation'
    })
  }
})

// Update conversation status
router.patch('/:conversationId/status', async (req, res) => {
  try {
    const { conversationId } = req.params
    const { status } = req.body

    if (!status || !['active', 'paused', 'archived'].includes(status)) {
      return res.status(400).json({
        success: false,
        error: 'Valid status (active, paused, archived) is required'
      })
    }

    // Check if conversation exists
    const conversation = await supabaseService.getConversation(conversationId)
    if (!conversation) {
      return res.status(404).json({
        success: false,
        error: 'Conversation not found'
      })
    }

    // Update status
    await supabaseService.updateConversationStatus(conversationId, status)

    // Emit real-time update
    const io = req.app.get('io')
    io.emit('conversation-status-update', {
      conversationId,
      status,
      updatedAt: new Date().toISOString()
    })

    res.json({
      success: true,
      data: {
        conversationId,
        status,
        updatedAt: new Date().toISOString()
      }
    })
  } catch (error) {
    console.error('Error updating conversation status:', error)
    res.status(500).json({
      success: false,
      error: 'Failed to update conversation status'
    })
  })
})

// Get conversation statistics
router.get('/stats/overview', async (req, res) => {
  try {
    const stats = await supabaseService.getConversationStats()
    
    res.json({
      success: true,
      data: stats
    })
  } catch (error) {
    console.error('Error getting conversation stats:', error)
    res.status(500).json({
      success: false,
      error: 'Failed to get conversation statistics'
    })
  }
})

// Search conversations
router.get('/search/:query', async (req, res) => {
  try {
    const { query } = req.params
    const { limit = 20 } = req.query

    const conversations = await supabaseService.getConversations()
    
    // Simple search implementation
    const searchResults = conversations.filter(conv => 
      conv.contact_name?.toLowerCase().includes(query.toLowerCase()) ||
      conv.phone_number?.includes(query) ||
      conv.last_message?.toLowerCase().includes(query.toLowerCase())
    )

    const limitedResults = searchResults.slice(0, parseInt(limit))

    res.json({
      success: true,
      data: limitedResults,
      query,
      count: limitedResults.length,
      total: searchResults.length
    })
  } catch (error) {
    console.error('Error searching conversations:', error)
    res.status(500).json({
      success: false,
      error: 'Failed to search conversations'
    })
  }
})

// Get conversations by status
router.get('/status/:status', async (req, res) => {
  try {
    const { status } = req.params
    const { limit = 50, offset = 0 } = req.query

    if (!['active', 'paused', 'archived'].includes(status)) {
      return res.status(400).json({
        success: false,
        error: 'Valid status (active, paused, archived) is required'
      })
    }

    const conversations = await supabaseService.getConversations()
    const filteredConversations = conversations.filter(conv => conv.status === status)

    // Apply pagination
    const paginatedConversations = filteredConversations.slice(
      parseInt(offset),
      parseInt(offset) + parseInt(limit)
    )

    res.json({
      success: true,
      data: paginatedConversations,
      status,
      pagination: {
        total: filteredConversations.length,
        limit: parseInt(limit),
        offset: parseInt(offset),
        hasMore: parseInt(offset) + parseInt(limit) < filteredConversations.length
      }
    })
  } catch (error) {
    console.error('Error getting conversations by status:', error)
    res.status(500).json({
      success: false,
      error: 'Failed to get conversations by status'
    })
  }
})

// Bulk update conversation status
router.patch('/bulk/status', async (req, res) => {
  try {
    const { conversationIds, status } = req.body

    if (!conversationIds || !Array.isArray(conversationIds) || conversationIds.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'conversationIds array is required'
      })
    }

    if (!status || !['active', 'paused', 'archived'].includes(status)) {
      return res.status(400).json({
        success: false,
        error: 'Valid status (active, paused, archived) is required'
      })
    }

    const results = []
    const errors = []

    for (const conversationId of conversationIds) {
      try {
        await supabaseService.updateConversationStatus(conversationId, status)
        results.push({ conversationId, status, success: true })
      } catch (error) {
        errors.push({ conversationId, error: error.message })
      }
    }

    // Emit real-time update for successful updates
    const io = req.app.get('io')
    results.forEach(result => {
      io.emit('conversation-status-update', {
        conversationId: result.conversationId,
        status: result.status,
        updatedAt: new Date().toISOString()
      })
    })

    res.json({
      success: true,
      data: {
        updated: results,
        errors: errors,
        summary: {
          total: conversationIds.length,
          successful: results.length,
          failed: errors.length
        }
      }
    })
  } catch (error) {
    console.error('Error bulk updating conversation status:', error)
    res.status(500).json({
      success: false,
      error: 'Failed to bulk update conversation status'
    })
  }
})

module.exports = router

