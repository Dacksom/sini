-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create conversations table
CREATE TABLE conversations (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    phone_number TEXT NOT NULL,
    contact_name TEXT,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'archived')),
    last_message TEXT,
    last_message_status TEXT CHECK (last_message_status IN ('sent', 'delivered', 'read', 'failed')),
    last_message_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    UNIQUE(phone_number)
);

-- Create messages table
CREATE TABLE messages (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    message_id TEXT UNIQUE, -- WhatsApp message ID
    direction TEXT NOT NULL CHECK (direction IN ('inbound', 'outbound')),
    content TEXT NOT NULL,
    message_type TEXT NOT NULL DEFAULT 'text' CHECK (message_type IN ('text', 'image', 'document', 'audio', 'video', 'template')),
    media_url TEXT,
    timestamp TIMESTAMP WITH TIME ZONE NOT NULL,
    status TEXT NOT NULL DEFAULT 'sent' CHECK (status IN ('sent', 'delivered', 'read', 'failed', 'received')),
    is_ai_response BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    INDEX idx_messages_conversation_id (conversation_id),
    INDEX idx_messages_timestamp (timestamp),
    INDEX idx_messages_direction (direction),
    INDEX idx_messages_ai_response (is_ai_response)
);

-- Create AI responses table
CREATE TABLE ai_responses (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    message_id UUID NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
    prompt_used TEXT NOT NULL,
    response_content TEXT NOT NULL,
    model_used TEXT NOT NULL,
    tokens_used INTEGER DEFAULT 0,
    response_time_ms INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    INDEX idx_ai_responses_message_id (message_id),
    INDEX idx_ai_responses_model (model_used),
    INDEX idx_ai_responses_created_at (created_at)
);

-- Create webhook logs table
CREATE TABLE webhook_logs (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    event_type TEXT NOT NULL,
    payload JSONB NOT NULL,
    processed BOOLEAN DEFAULT FALSE,
    error_message TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    INDEX idx_webhook_logs_event_type (event_type),
    INDEX idx_webhook_logs_processed (processed),
    INDEX idx_webhook_logs_created_at (created_at)
);

-- Create indexes for better performance
CREATE INDEX idx_conversations_phone_number ON conversations(phone_number);
CREATE INDEX idx_conversations_status ON conversations(status);
CREATE INDEX idx_conversations_last_message_at ON conversations(last_message_at);
CREATE INDEX idx_conversations_created_at ON conversations(created_at);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger to automatically update updated_at
CREATE TRIGGER update_conversations_updated_at 
    BEFORE UPDATE ON conversations 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Create function to get conversation statistics
CREATE OR REPLACE FUNCTION get_conversation_stats()
RETURNS TABLE (
    total_conversations BIGINT,
    active_conversations BIGINT,
    paused_conversations BIGINT,
    archived_conversations BIGINT,
    total_messages BIGINT,
    ai_responses BIGINT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        (SELECT COUNT(*) FROM conversations) as total_conversations,
        (SELECT COUNT(*) FROM conversations WHERE status = 'active') as active_conversations,
        (SELECT COUNT(*) FROM conversations WHERE status = 'paused') as paused_conversations,
        (SELECT COUNT(*) FROM conversations WHERE status = 'archived') as archived_conversations,
        (SELECT COUNT(*) FROM messages) as total_messages,
        (SELECT COUNT(*) FROM messages WHERE is_ai_response = TRUE) as ai_responses;
END;
$$ LANGUAGE plpgsql;

-- Create function to get message statistics for a conversation
CREATE OR REPLACE FUNCTION get_conversation_message_stats(conv_id UUID)
RETURNS TABLE (
    total_messages BIGINT,
    inbound_messages BIGINT,
    outbound_messages BIGINT,
    ai_responses BIGINT,
    last_message_at TIMESTAMP WITH TIME ZONE
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        COUNT(*) as total_messages,
        COUNT(*) FILTER (WHERE direction = 'inbound') as inbound_messages,
        COUNT(*) FILTER (WHERE direction = 'outbound') as outbound_messages,
        COUNT(*) FILTER (WHERE is_ai_response = TRUE) as ai_responses,
        MAX(timestamp) as last_message_at
    FROM messages 
    WHERE conversation_id = conv_id;
END;
$$ LANGUAGE plpgsql;

-- Create view for conversation summary
CREATE VIEW conversation_summary AS
SELECT 
    c.id,
    c.phone_number,
    c.contact_name,
    c.status,
    c.last_message,
    c.last_message_status,
    c.last_message_at,
    c.created_at,
    c.updated_at,
    COALESCE(msg_stats.total_messages, 0) as message_count,
    COALESCE(msg_stats.ai_responses, 0) as ai_response_count,
    COALESCE(msg_stats.inbound_messages, 0) as inbound_count,
    COALESCE(msg_stats.outbound_messages, 0) as outbound_count
FROM conversations c
LEFT JOIN LATERAL get_conversation_message_stats(c.id) as msg_stats ON true;

-- Create RLS (Row Level Security) policies
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE webhook_logs ENABLE ROW LEVEL SECURITY;

-- Create policies (adjust based on your authentication needs)
-- For now, allowing all operations - you should restrict this based on your auth system
CREATE POLICY "Allow all operations on conversations" ON conversations FOR ALL USING (true);
CREATE POLICY "Allow all operations on messages" ON messages FOR ALL USING (true);
CREATE POLICY "Allow all operations on ai_responses" ON ai_responses FOR ALL USING (true);
CREATE POLICY "Allow all operations on webhook_logs" ON webhook_logs FOR ALL USING (true);

-- Insert sample data (optional - remove in production)
INSERT INTO conversations (phone_number, contact_name, status) VALUES
('+1234567890', 'Juan Pérez', 'active'),
('+0987654321', 'María García', 'active'),
('+1122334455', 'Carlos López', 'paused');

-- Add some sample messages
INSERT INTO messages (conversation_id, message_id, direction, content, message_type, timestamp, status) 
SELECT 
    c.id,
    'msg_' || generate_random_uuid(),
    CASE WHEN random() > 0.5 THEN 'inbound' ELSE 'outbound' END,
    CASE 
        WHEN random() > 0.7 THEN 'Hola, ¿cómo estás?'
        WHEN random() > 0.4 THEN 'Necesito información sobre tus servicios'
        ELSE 'Gracias por tu respuesta'
    END,
    'text',
    NOW() - (random() * interval '7 days'),
    CASE 
        WHEN random() > 0.8 THEN 'read'
        WHEN random() > 0.6 THEN 'delivered'
        ELSE 'sent'
    END
FROM conversations c
CROSS JOIN generate_series(1, 5);

