import { pool } from '../db';
import { MQTTService } from './mqttService';

export interface VoiceMessage {
    id?: number;
    dog_id: number;
    user_id: number;
    device_id: string;
    audio_url?: string;
    audio_base64?: string;
    duration_seconds: number;
    file_size_bytes: number;
    status: 'pending' | 'sent' | 'delivered' | 'played' | 'failed';
    delivery_acknowledged: boolean;
    playback_acknowledged: boolean;
    error_message?: string;
    mqtt_message_id?: string;
    created_at?: Date;
    sent_at?: Date;
    delivered_at?: Date;
    played_at?: Date;
}

/**
 * Voice Message Service - Send voice messages to neckband device
 * 
 * Features:
 * - Audio compression and format validation
 * - Secure device command delivery via MQTT
 * - Delivery acknowledgment tracking
 * - Playback failure handling
 * - Rate limiting
 */
export class VoiceMessageService {
    // Audio constraints
    private static readonly MAX_DURATION_SECONDS = 30;
    private static readonly MAX_FILE_SIZE_BYTES = 500 * 1024; // 500 KB
    private static readonly SUPPORTED_FORMATS = ['mp3', 'wav', 'aac', 'webm'];
    private static readonly RATE_LIMIT_MESSAGES_PER_HOUR = 10;

    /**
     * Create and send voice message
     */
    static async sendVoiceMessage(
        dogId: number,
        userId: number,
        audioData: {
            url?: string;
            base64?: string;
            durationSeconds: number;
            fileSizeBytes: number;
            format?: string;
        }
    ): Promise<VoiceMessage> {
        // Validation
        this.validateAudioData(audioData);

        // Rate limiting check
        await this.checkRateLimit(userId);

        // Get device ID for the dog
        const deviceResult = await pool.query(
            'SELECT device_id FROM dogs WHERE id = $1',
            [dogId]
        );

        if (deviceResult.rows.length === 0 || !deviceResult.rows[0].device_id) {
            throw new Error('Dog not found or device not assigned');
        }

        const deviceId = deviceResult.rows[0].device_id;

        // Create voice message record
        const insertResult = await pool.query(
            `INSERT INTO voice_messages
             (dog_id, user_id, device_id, audio_url, audio_base64, duration_seconds, file_size_bytes, status)
             VALUES ($1, $2, $3, $4, $5, $6, $7, 'pending')
             RETURNING *`,
            [
                dogId,
                userId,
                deviceId,
                audioData.url || null,
                audioData.base64 || null,
                audioData.durationSeconds,
                audioData.fileSizeBytes
            ]
        );

        const voiceMessage = this.mapRowToVoiceMessage(insertResult.rows[0]);

        // Send via MQTT
        try {
            const mqttMessageId = await MQTTService.sendVoiceMessage(deviceId, {
                url: audioData.url,
                base64: audioData.base64,
                durationSeconds: audioData.durationSeconds
            });

            // Update with MQTT message ID and status
            await pool.query(
                `UPDATE voice_messages
                 SET mqtt_message_id = $1, status = 'sent', sent_at = NOW()
                 WHERE id = $2`,
                [mqttMessageId, voiceMessage.id]
            );

            voiceMessage.mqtt_message_id = mqttMessageId;
            voiceMessage.status = 'sent';
            voiceMessage.sent_at = new Date();

        } catch (error: any) {
            // Mark as failed
            await pool.query(
                `UPDATE voice_messages
                 SET status = 'failed', error_message = $1
                 WHERE id = $2`,
                [error.message || 'MQTT send failed', voiceMessage.id]
            );

            voiceMessage.status = 'failed';
            voiceMessage.error_message = error.message || 'MQTT send failed';
        }

        // SIMULATION: Simulate device response for demo purposes
        // In a real environment, this would happen via MQTT callbacks from the actual device
        if (voiceMessage.status === 'sent' && voiceMessage.mqtt_message_id) {
            this.simulateDeviceResponse(voiceMessage.id!, voiceMessage.mqtt_message_id);
        }

        return voiceMessage;
    }

    /**
     * SIMULATION: Simulate device lifecycle events
     * This mimics the device receiving, processing, and playing the audio
     */
    private static async simulateDeviceResponse(messageId: number, mqttMessageId: string): Promise<void> {
        // 1. Simulate "Delivered" after 2 seconds
        setTimeout(async () => {
            try {
                console.log(`[SIMULATION] Message ${messageId} delivered`);
                await this.acknowledgeDelivery(messageId, mqttMessageId);
            } catch (err) {
                console.error('[SIMULATION] Error marking delivered:', err);
            }
        }, 2000);

        // 2. Simulate "Played" after 5 seconds (2s delivery + 3s buffering/playing)
        setTimeout(async () => {
            try {
                console.log(`[SIMULATION] Message ${messageId} played`);
                await this.acknowledgePlayback(messageId, mqttMessageId);
            } catch (err) {
                console.error('[SIMULATION] Error marking played:', err);
            }
        }, 5000);
    }

    /**
     * Validate audio data constraints
     */
    private static validateAudioData(audioData: {
        url?: string;
        base64?: string;
        durationSeconds: number;
        fileSizeBytes: number;
        format?: string;
    }): void {
        if (!audioData.url && !audioData.base64) {
            throw new Error('Either audio_url or audio_base64 must be provided');
        }

        if (audioData.durationSeconds > this.MAX_DURATION_SECONDS) {
            throw new Error(`Audio duration exceeds maximum of ${this.MAX_DURATION_SECONDS} seconds`);
        }

        if (audioData.fileSizeBytes > this.MAX_FILE_SIZE_BYTES) {
            throw new Error(`File size exceeds maximum of ${this.MAX_FILE_SIZE_BYTES / 1024} KB`);
        }

        if (audioData.format && !this.SUPPORTED_FORMATS.includes(audioData.format.toLowerCase())) {
            throw new Error(`Unsupported audio format. Supported: ${this.SUPPORTED_FORMATS.join(', ')}`);
        }
    }

    /**
     * Check rate limiting
     */
    private static async checkRateLimit(userId: number): Promise<void> {
        const oneHourAgo = new Date();
        oneHourAgo.setHours(oneHourAgo.getHours() - 1);

        const result = await pool.query(
            `SELECT COUNT(*) as count
             FROM voice_messages
             WHERE user_id = $1
             AND created_at > $2
             AND status != 'failed'`,
            [userId, oneHourAgo]
        );

        const count = parseInt(result.rows[0].count);
        if (count >= this.RATE_LIMIT_MESSAGES_PER_HOUR) {
            throw new Error(`Rate limit exceeded. Maximum ${this.RATE_LIMIT_MESSAGES_PER_HOUR} messages per hour.`);
        }
    }

    /**
     * Acknowledge delivery from device
     */
    static async acknowledgeDelivery(messageId: number, mqttMessageId: string): Promise<void> {
        await pool.query(
            `UPDATE voice_messages
             SET delivery_acknowledged = TRUE, delivered_at = NOW(), status = 'delivered'
             WHERE id = $1 AND mqtt_message_id = $2`,
            [messageId, mqttMessageId]
        );
    }

    /**
     * Acknowledge playback from device
     */
    static async acknowledgePlayback(messageId: number, mqttMessageId: string): Promise<void> {
        await pool.query(
            `UPDATE voice_messages
             SET playback_acknowledged = TRUE, played_at = NOW(), status = 'played'
             WHERE id = $1 AND mqtt_message_id = $2`,
            [messageId, mqttMessageId]
        );
    }

    /**
     * Handle playback failure
     */
    static async handlePlaybackFailure(messageId: number, errorMessage: string): Promise<void> {
        await pool.query(
            `UPDATE voice_messages
             SET status = 'failed', error_message = $1
             WHERE id = $2`,
            [errorMessage, messageId]
        );
    }

    /**
     * Get voice message history for a dog
     */
    static async getMessageHistory(dogId: number, limit: number = 50): Promise<VoiceMessage[]> {
        const result = await pool.query(
            `SELECT * FROM voice_messages
             WHERE dog_id = $1
             ORDER BY created_at DESC
             LIMIT $2`,
            [dogId, limit]
        );

        return result.rows.map(row => this.mapRowToVoiceMessage(row));
    }

    /**
     * Get pending messages (for retry logic)
     */
    static async getPendingMessages(): Promise<VoiceMessage[]> {
        const result = await pool.query(
            `SELECT * FROM voice_messages
             WHERE status = 'pending'
             AND created_at > NOW() - INTERVAL '1 hour'
             ORDER BY created_at ASC`
        );

        return result.rows.map(row => this.mapRowToVoiceMessage(row));
    }

    /**
     * Retry failed message
     */
    static async retryMessage(messageId: number): Promise<VoiceMessage> {
        const result = await pool.query(
            `SELECT * FROM voice_messages WHERE id = $1`,
            [messageId]
        );

        if (result.rows.length === 0) {
            throw new Error('Message not found');
        }

        const message = this.mapRowToVoiceMessage(result.rows[0]);

        if (message.status !== 'failed') {
            throw new Error('Can only retry failed messages');
        }

        // Resend via MQTT
        try {
            const mqttMessageId = await MQTTService.sendVoiceMessage(message.device_id, {
                url: message.audio_url,
                base64: message.audio_base64,
                durationSeconds: message.duration_seconds
            });

            await pool.query(
                `UPDATE voice_messages
                 SET mqtt_message_id = $1, status = 'sent', sent_at = NOW(), error_message = NULL
                 WHERE id = $2`,
                [mqttMessageId, messageId]
            );

            return { ...message, mqtt_message_id: mqttMessageId, status: 'sent', sent_at: new Date() };
        } catch (error: any) {
            await pool.query(
                `UPDATE voice_messages
                 SET error_message = $1
                 WHERE id = $2`,
                [error.message || 'Retry failed', messageId]
            );
            throw error;
        }
    }

    private static mapRowToVoiceMessage(row: any): VoiceMessage {
        return {
            id: row.id,
            dog_id: row.dog_id,
            user_id: row.user_id,
            device_id: row.device_id,
            audio_url: row.audio_url,
            audio_base64: row.audio_base64,
            duration_seconds: row.duration_seconds,
            file_size_bytes: row.file_size_bytes,
            status: row.status,
            delivery_acknowledged: row.delivery_acknowledged,
            playback_acknowledged: row.playback_acknowledged,
            error_message: row.error_message,
            mqtt_message_id: row.mqtt_message_id,
            created_at: row.created_at,
            sent_at: row.sent_at,
            delivered_at: row.delivered_at,
            played_at: row.played_at
        };
    }
}
