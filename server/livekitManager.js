const { AccessToken } = require('livekit-server-sdk');

/**
 * LiveKit Manager
 * Handles token generation for video room access
 */
class LiveKitManager {
    constructor(apiKey, apiSecret) {
        this.apiKey = apiKey;
        this.apiSecret = apiSecret;

        if (!apiKey || !apiSecret) {
            throw new Error('LiveKit API credentials not configured');
        }

        console.log('✅ LiveKit Manager initialized');
    }

    /**
     * Generate access token for a participant to join a LiveKit room
     * @param {string} roomId - LiveKit room ID (same as our room ID)
     * @param {string} participantName - User's display name
     * @param {string} participantId - Unique user ID (socket ID)
     * @returns {string} JWT token
     */
    async generateToken(roomId, participantName, participantId) {
        try {
            const token = new AccessToken(this.apiKey, this.apiSecret, {
                identity: participantId,
                name: participantName,
            });

            // Grant permissions
            token.addGrant({
                room: roomId,
                roomJoin: true,
                canPublish: true,
                canSubscribe: true,
                canPublishData: true,
            });

            const jwt = await token.toJwt();
            console.log(`🎫 Generated LiveKit token for ${participantName} in room ${roomId}`);
            console.log(`📝 Token type: ${typeof jwt}, length: ${jwt?.length || 0}`);

            return jwt;
        } catch (error) {
            console.error('❌ Error generating LiveKit token:', error);
            throw error;
        }
    }
}

module.exports = LiveKitManager;
