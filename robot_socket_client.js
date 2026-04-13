const net = require('net');

class RobotClient {
constructor(actionPort = 12345, perceptionPort = 12346, audioPort = 12346) {
        this.actionPort = actionPort;
        this.perceptionPort = perceptionPort;
        this.audioPort = audioPort;
        this.macHost = '10.0.0.2';
        this.robotHost = '127.0.0.1';
        this.currentPos = { x: 0, y: 0, z: 0 };
    }

    /**
     * Moves the robot's end effector relative to its current position.
     * x (+ forward) , y (+ right), and z (+ up) represent the displacement offset in millimeters.
     */
    async move(dx, dy, dz) {
        // Update internal tracker based on relative movement
        this.currentPos.x += dx;
        this.currentPos.y += dy;
        this.currentPos.z += dz;
        return await this._sendToLocalhost('move', [dx, dy, dz]);
    }

    /**
     * Moves to an absolute coordinate by calculating the
     * difference from the current internal position.
     * x (+ forward) , y (+ right), and z (+ up) represent the displacement offset in millimeters.
     */
    async moveTo(targetX, targetY, targetZ) {
        const dx = targetX - this.currentPos.x;
        const dy = targetY - this.currentPos.y;
        const dz = targetZ - this.currentPos.z;

        console.log(`[moveTo] Target: (${targetX}, ${targetY}, ${targetZ}) | Offset: [${dx}, ${dy}, ${dz}]`);

        // Use the existing relative move primitive
        return await this.move(dx, dy, dz);
    }

    /**
     * Release the grip by opening the gripper claws.
     */
    async openGripper() {
        return await this._sendToLocalhost('setGripper', [false]);
    }

    /**
     * Secure an object by closing the gripper claws.
     */
    async closeGripper() {
        return await this._sendToLocalhost('setGripper', [true]);
    }

    /**
     * Turn on the onboard LED to provide visual feedback to the human (e.g., 'red', 'green', 'blue').
     */
    async turnOnLED() {
        return await this._sendToLocalhost('turnOnLED');
    }

    /**
     * Turn off the onboard LED to provide visual feedback to the human (e.g., 'red', 'green', 'blue').
     */
    async turnOffLED() {
        return await this._sendToLocalhost('turnOffLED');
    }

    /**
     * Calculate the linear distance in mm between two objects or points (e.g., 'robotic arm' and 'human').
     */
    async distanceBetweenObjects(obj1, obj2) {
        return await this.getPerception('distanceBetweenObjects', [obj1, obj2]);
    }

    /**
     * Check if a human hand is present in the camera's field of view. Returns boolean.
     */
    async isHandDetected() {
        return await this.getPerception('isHandDetected');
    }

    /**
     * Identify the type of hand gesture being made by the human. Returns string: 'none', 'pre-grasp', 'grasped'.
     */
    async handGestureType() {
        return await this.getPerception('handGestureType');
    }

    /**
     * Check the current state of the robotic gripper. Returns true if closed, false if open.
     */
    async isGripperClosed() {
        return await this._send_to_robot({ type: 'GET', key: 'gripperClosed' }, this.actionPort);
    }

    /**
     * Use text-to-speech to communicate a message or error to the human operator, but it doesn't pause for the sentence to finish.
     */
    async speakToHumanNonBlock(message) {
        console.log(`[Robot Speech]: ${message}`);
        const payload = { type: 'ACTION', cmd: 'speakToHuman', args: [message] };
        return await this._sendToMacOS(payload, this.audioPort);
    }

    /**
     * Use text-to-speech to communicate a message or error to the human operator, and it pauses for the sentence to finish.
     */
    async speakToHuman(message) {
        const sleep = (ms) => new Promise(res => setTimeout(res, ms));
        console.log(`[Robot Speech]: ${message}`);

        const payload = {
            type: 'ACTION',
            cmd: 'speakToHuman',
            args: [message]
        };

        // 1️⃣ 统计单词数（按空格分割）
        const wordCount = message.trim().split(/\s+/).length;

        // 2️⃣ 计算说话时长（175 words per minute）
        const secondsPerWord = 60 / 175;   // ≈ 0.343
        const durationMs = wordCount * secondsPerWord * 1000;

        // 3️⃣ 发送语音命令
        const result = await this._sendToMacOS(payload, this.audioPort);

        // 4️⃣ 等待语音播放完成
        await sleep(durationMs);

        return result;
    }

    /**
     * Resets the robot to its home/initial configuration.
     */
    async resetPosition() {
        this.currentPos = { x: 0, y: 0, z: 0 };
        return await this._send_to_robot({ type: 'ACTION', cmd: 'reset' }, this.actionPort);
    }

    /**
     * Enable Torque.
     */
     async enableTorque() {
        return await this._sendToLocalhost('enableTorque');
     }

    /**
     * Disable Torque.
     */
     async disableTorque() {
        return await this._sendToLocalhost('disableTorque');
     }

    /**
     * Performs a vocal 3-2-1 countdown. Useful for syncing actions with humans.
     */
    async countDownThreeTwoOne() {
        const sleep = (ms) => new Promise(res => setTimeout(res, ms));
        const counts = ["Three", "Two", "One"];
        for (const text of counts) {
            await this.speakToHuman(text);
            await sleep(1000);
        }
    }

    /**
     * Internal communication for Perception (10.0.0.2)
     */
    async _sendToMacOS(payload, port) {
        return new Promise((resolve, reject) => {
            const client = new net.Socket();
            client.setTimeout(2000);

            client.connect(port, this.macHost, () => {
                client.write(JSON.stringify(payload));
            });

            client.on('data', (data) => {
                resolve(json_parse_safe(data));
                client.destroy();
            });

            client.on('error', (err) => reject(err));
            client.on('timeout', () => {
                client.destroy();
                reject(new Error(`Timeout on perception port ${port}`));
            });
        });
    }

    /**
     * Internal communication for Robot Hardware (127.0.0.1)
     */
    async _send_to_robot(payload, port) {
        return new Promise((resolve, reject) => {
            const client = new net.Socket();
            client.setTimeout(20000);

            client.connect(port, this.robotHost, () => {
                client.write(JSON.stringify(payload));
            });

            client.on('data', (data) => {
                resolve(json_parse_safe(data));
                client.destroy();
            });

            client.on('error', (err) => reject(err));
            client.on('timeout', () => {
                client.destroy();
                reject(new Error(`Timeout on robot port ${port}`));
            });
        });
    }

    // ==========================================
    // Perception Primitives -> 12346 (10.0.0.2)
    // ==========================================
    async getPerception(key, args = []) {
        const result = await this._sendToMacOS({ type: 'GET', key: key, args: args }, this.perceptionPort);
        console.log(`[Perception] Key: ${key}, Value: ${JSON.stringify(result)}`);
        return result;
    }


    // ==========================================
    // Action Primitives -> 12345 (127.0.0.1)
    // ==========================================
    async _sendToLocalhost(cmd, args = []) {
        return await this._send_to_robot({ type: 'ACTION', cmd: cmd, args: args }, this.actionPort);
    }
}

function json_parse_safe(data) {
    try {
        return JSON.parse(data.toString());
    } catch(e) {
        return data.toString();
    }
}

module.exports = RobotClient;