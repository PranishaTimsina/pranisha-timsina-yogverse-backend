const axios = require('axios');

class ZoomService {
    constructor() {
        this.accountId = process.env.ZOOM_ACCOUNT_ID;
        this.clientId = process.env.ZOOM_CLIENT_ID;
        this.clientSecret = process.env.ZOOM_CLIENT_SECRET;
        this.providedToken = process.env.ZOOM_TOKEN;
        this.accessToken = null;
        this.tokenExpiresAt = 0;
    }

    async getAccessToken() {
        if (this.accessToken && Date.now() < this.tokenExpiresAt) {
            return this.accessToken;
        }

        try {
            const tokenUrl = `https://zoom.us/oauth/token?grant_type=account_credentials&account_id=${this.accountId}`;
            const authHeader = Buffer.from(`${this.clientId}:${this.clientSecret}`).toString('base64');

            const response = await axios.post(tokenUrl, {}, {
                headers: {
                    'Authorization': `Basic ${authHeader}`
                }
            });

            this.accessToken = response.data.access_token;
            this.tokenExpiresAt = Date.now() + (response.data.expires_in - 300) * 1000;
            return this.accessToken;
        } catch (error) {
            console.error('Error fetching Zoom access token:', error.response ? error.response.data : error.message);
            if (this.providedToken) {
                return this.providedToken;
            }
            throw new Error('Failed to get Zoom access token');
        }
    }

    async createMeeting(topic, startTime, durationMins) {
        try {
            const token = await this.getAccessToken();
            const createUrl = 'https://api.zoom.us/v2/users/me/meetings';

            const response = await axios.post(createUrl, {
                topic: topic,
                type: 2,
                start_time: startTime,
                duration: durationMins,
                settings: {
                    join_before_host: true,
                    host_video: true,
                    participant_video: true,
                    mute_upon_entry: true,
                    waiting_room: false
                }
            }, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            return {
                id: response.data.id,
                joinUrl: response.data.join_url,
                startUrl: response.data.start_url
            };
        } catch (error) {
            console.error('Error creating Zoom meeting:', error.response ? error.response.data : error.message);
            throw new Error('Failed to create Zoom meeting');
        }
    }
}

module.exports = new ZoomService();