-- Seed data for development/testing
-- This file contains sample data to help with development and testing

-- Clear existing data (be careful in production!)
-- DELETE FROM messages;
-- DELETE FROM ai_responses;
-- DELETE FROM conversations;

-- Insert sample conversations
INSERT INTO conversations (phone_number, contact_name, status, last_message, last_message_status, last_message_at) VALUES
('+1234567890', 'Juan Pérez', 'active', 'Hola, ¿cómo estás?', 'read', NOW() - interval '2 hours'),
('+0987654321', 'María García', 'active', 'Necesito información sobre tus servicios', 'delivered', NOW() - interval '1 hour'),
('+1122334455', 'Carlos López', 'paused', 'Gracias por tu respuesta', 'sent', NOW() - interval '3 hours'),
('+5566778899', 'Ana Martínez', 'active', '¿Cuál es el horario de atención?', 'read', NOW() - interval '30 minutes'),
('+9988776655', 'Pedro Rodríguez', 'archived', 'Hasta luego', 'read', NOW() - interval '1 day');

-- Insert sample messages for each conversation
-- Conversation 1: Juan Pérez
INSERT INTO messages (conversation_id, message_id, direction, content, message_type, timestamp, status, is_ai_response) 
SELECT 
    c.id,
    'msg_' || generate_random_uuid(),
    'inbound',
    'Hola, buenos días',
    'text',
    NOW() - interval '3 hours',
    'read',
    false
FROM conversations c WHERE c.phone_number = '+1234567890';

INSERT INTO messages (conversation_id, message_id, direction, content, message_type, timestamp, status, is_ai_response) 
SELECT 
    c.id,
    'msg_' || generate_random_uuid(),
    'outbound',
    '¡Hola Juan! Buenos días, ¿en qué puedo ayudarte hoy?',
    'text',
    NOW() - interval '2 hours 55 minutes',
    'read',
    true
FROM conversations c WHERE c.phone_number = '+1234567890';

INSERT INTO messages (conversation_id, message_id, direction, content, message_type, timestamp, status, is_ai_response) 
SELECT 
    c.id,
    'msg_' || generate_random_uuid(),
    'inbound',
    'Hola, ¿cómo estás?',
    'text',
    NOW() - interval '2 hours',
    'read',
    false
FROM conversations c WHERE c.phone_number = '+1234567890';

-- Conversation 2: María García
INSERT INTO messages (conversation_id, message_id, direction, content, message_type, timestamp, status, is_ai_response) 
SELECT 
    c.id,
    'msg_' || generate_random_uuid(),
    'inbound',
    'Hola, necesito información sobre sus servicios',
    'text',
    NOW() - interval '1 hour 30 minutes',
    'delivered',
    false
FROM conversations c WHERE c.phone_number = '+0987654321';

INSERT INTO messages (conversation_id, message_id, direction, content, message_type, timestamp, status, is_ai_response) 
SELECT 
    c.id,
    'msg_' || generate_random_uuid(),
    'outbound',
    '¡Hola María! Claro, estaré encantado de ayudarte. ¿Qué tipo de servicio te interesa?',
    'text',
    NOW() - interval '1 hour 25 minutes',
    'delivered',
    true
FROM conversations c WHERE c.phone_number = '+0987654321';

INSERT INTO messages (conversation_id, message_id, direction, content, message_type, timestamp, status, is_ai_response) 
SELECT 
    c.id,
    'msg_' || generate_random_uuid(),
    'inbound',
    'Necesito información sobre tus servicios',
    'text',
    NOW() - interval '1 hour',
    'delivered',
    false
FROM conversations c WHERE c.phone_number = '+0987654321';

-- Conversation 3: Carlos López
INSERT INTO messages (conversation_id, message_id, direction, content, message_type, timestamp, status, is_ai_response) 
SELECT 
    c.id,
    'msg_' || generate_random_uuid(),
    'inbound',
    '¿Cuánto cuesta el servicio básico?',
    'text',
    NOW() - interval '4 hours',
    'sent',
    false
FROM conversations c WHERE c.phone_number = '+1122334455';

INSERT INTO messages (conversation_id, message_id, direction, content, message_type, timestamp, status, is_ai_response) 
SELECT 
    c.id,
    'msg_' || generate_random_uuid(),
    'outbound',
    'El servicio básico tiene un costo de $50 mensuales. ¿Te gustaría más detalles?',
    'text',
    NOW() - interval '3 hours 50 minutes',
    'sent',
    true
FROM conversations c WHERE c.phone_number = '+1122334455';

INSERT INTO messages (conversation_id, message_id, direction, content, message_type, timestamp, status, is_ai_response) 
SELECT 
    c.id,
    'msg_' || generate_random_uuid(),
    'inbound',
    'Gracias por tu respuesta',
    'text',
    NOW() - interval '3 hours',
    'sent',
    false
FROM conversations c WHERE c.phone_number = '+1122334455';

-- Conversation 4: Ana Martínez
INSERT INTO messages (conversation_id, message_id, direction, content, message_type, timestamp, status, is_ai_response) 
SELECT 
    c.id,
    'msg_' || generate_random_uuid(),
    'inbound',
    '¿Cuál es el horario de atención?',
    'text',
    NOW() - interval '45 minutes',
    'read',
    false
FROM conversations c WHERE c.phone_number = '+5566778899';

INSERT INTO messages (conversation_id, message_id, direction, content, message_type, timestamp, status, is_ai_response) 
SELECT 
    c.id,
    'msg_' || generate_random_uuid(),
    'outbound',
    'Nuestro horario de atención es de lunes a viernes de 9:00 AM a 6:00 PM. ¿Hay algo más en lo que pueda ayudarte?',
    'text',
    NOW() - interval '40 minutes',
    'read',
    true
FROM conversations c WHERE c.phone_number = '+5566778899';

-- Conversation 5: Pedro Rodríguez (archived)
INSERT INTO messages (conversation_id, message_id, direction, content, message_type, timestamp, status, is_ai_response) 
SELECT 
    c.id,
    'msg_' || generate_random_uuid(),
    'inbound',
    'Hasta luego',
    'text',
    NOW() - interval '1 day 2 hours',
    'read',
    false
FROM conversations c WHERE c.phone_number = '+9988776655';

INSERT INTO messages (conversation_id, message_id, direction, content, message_type, timestamp, status, is_ai_response) 
SELECT 
    c.id,
    'msg_' || generate_random_uuid(),
    'outbound',
    '¡Hasta luego Pedro! Que tengas un excelente día.',
    'text',
    NOW() - interval '1 day 1 hour 55 minutes',
    'read',
    true
FROM conversations c WHERE c.phone_number = '+9988776655';

-- Insert AI response metadata
INSERT INTO ai_responses (message_id, prompt_used, response_content, model_used, tokens_used, response_time_ms)
SELECT 
    m.id,
    'Hola, buenos días',
    '¡Hola Juan! Buenos días, ¿en qué puedo ayudarte hoy?',
    'gpt-4',
    45,
    1200
FROM messages m 
JOIN conversations c ON m.conversation_id = c.id 
WHERE c.phone_number = '+1234567890' AND m.is_ai_response = true AND m.content LIKE '%Juan%';

INSERT INTO ai_responses (message_id, prompt_used, response_content, model_used, tokens_used, response_time_ms)
SELECT 
    m.id,
    'Hola, necesito información sobre sus servicios',
    '¡Hola María! Claro, estaré encantado de ayudarte. ¿Qué tipo de servicio te interesa?',
    'gpt-4',
    52,
    1350
FROM messages m 
JOIN conversations c ON m.conversation_id = c.id 
WHERE c.phone_number = '+0987654321' AND m.is_ai_response = true AND m.content LIKE '%María%';

INSERT INTO ai_responses (message_id, prompt_used, response_content, model_used, tokens_used, response_time_ms)
SELECT 
    m.id,
    '¿Cuánto cuesta el servicio básico?',
    'El servicio básico tiene un costo de $50 mensuales. ¿Te gustaría más detalles?',
    'gpt-4',
    38,
    980
FROM messages m 
JOIN conversations c ON m.conversation_id = c.id 
WHERE c.phone_number = '+1122334455' AND m.is_ai_response = true AND m.content LIKE '%servicio básico%';

INSERT INTO ai_responses (message_id, prompt_used, response_content, model_used, tokens_used, response_time_ms)
SELECT 
    m.id,
    '¿Cuál es el horario de atención?',
    'Nuestro horario de atención es de lunes a viernes de 9:00 AM a 6:00 PM. ¿Hay algo más en lo que pueda ayudarte?',
    'gpt-4',
    58,
    1450
FROM messages m 
JOIN conversations c ON m.conversation_id = c.id 
WHERE c.phone_number = '+5566778899' AND m.is_ai_response = true AND m.content LIKE '%horario%';

INSERT INTO ai_responses (message_id, prompt_used, response_content, model_used, tokens_used, response_time_ms)
SELECT 
    m.id,
    'Hasta luego',
    '¡Hasta luego Pedro! Que tengas un excelente día.',
    'gpt-4',
    28,
    750
FROM messages m 
JOIN conversations c ON m.conversation_id = c.id 
WHERE c.phone_number = '+9988776655' AND m.is_ai_response = true AND m.content LIKE '%Pedro%';

-- Insert some webhook logs for testing
INSERT INTO webhook_logs (event_type, payload, processed) VALUES
('whatsapp_message', '{"entry":[{"changes":[{"value":{"messages":[{"id":"test_msg_1","from":"+1234567890","timestamp":"1640995200","type":"text","text":{"body":"Test message"}}]}}]}]}', true),
('whatsapp_status', '{"entry":[{"changes":[{"value":{"statuses":[{"id":"test_msg_1","status":"delivered","timestamp":"1640995260"}]}}]}]}', true),
('whatsapp_message', '{"entry":[{"changes":[{"value":{"messages":[{"id":"test_msg_2","from":"+0987654321","timestamp":"1640995800","type":"text","text":{"body":"Another test message"}}]}}]}]}', false);

-- Update conversation statistics
UPDATE conversations SET 
    last_message_at = (
        SELECT MAX(timestamp) 
        FROM messages 
        WHERE conversation_id = conversations.id
    ),
    last_message = (
        SELECT content 
        FROM messages 
        WHERE conversation_id = conversations.id 
        ORDER BY timestamp DESC 
        LIMIT 1
    ),
    last_message_status = (
        SELECT status 
        FROM messages 
        WHERE conversation_id = conversations.id 
        ORDER BY timestamp DESC 
        LIMIT 1
    );

