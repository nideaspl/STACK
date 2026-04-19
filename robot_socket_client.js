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
     * speed:
     * - 0.1: slow
     * - 0.25: default
     * - 0.5: fast
     * - 1.0: fastest
     */
    async move(dx, dy, dz, speed) {
        console.log(`[Action] move | args=[${dx}, ${dy}, ${dz}], ${speed}] `);
        this.currentPos.x += dx;
        this.currentPos.y += dy;
        this.currentPos.z += dz;
        console.log(`[State] currentPos=${JSON.stringify(this.currentPos)}`);
        const result = await this._sendToLocalhost('move', [dx, dy, dz, speed]);
        console.log(`[ActionResult] move | result=${JSON.stringify(result)}`);
        return result;
    }

    /**
     * Rotate the robot's joint.
     * joint: string, including base shoulder elbow wrist roll hand
     * angle: in radians
     * angle_limits = {
     *     'base': (-0.6, 0.6),
     *     'shoulder': (0, 1.57),
     *     'elbow': (0, 1.57),
     *     'wrist': (-1.57, 1.57),
     *     'roll': (-3.14, 3.14),
     *     'hand': (1.08, 3.14)
     *  }
     * speed:
     * - 0.1: slow
     * - 0.25: default
     * - 0.5: fast
     * - 1.0: fastest
     */
    async rotateJointByName(joint, angle, speed) {
        console.log(`[Action] rotateJointByName | args=[${joint}, ${angle}], ${speed}] `);
        const result = await this._sendToLocalhost('rotateJointByName', [joint, angle, speed]);
        console.log(`[ActionResult] rotateJointByName | result=${JSON.stringify(result)}`);
        return result;
    }

    /**
     * Check the current joint state of the robot in radians.
     * E.g. [SensorResult] getCurrentJointsPosition | result={"status":"success","data":{"b":-0.01994175,"s":0.053689328,"e":1.618349731,"t":0.007669904,"r":-0.003067962,"g":2.74582561}} | type=object
     */
    async getCurrentJointsPosition() {
        console.log(`[Sensor] getCurrentJointsPosition`);
        try {
            const result = await this._send_to_robot({ type: 'GET', key: 'currentJoints' }, this.actionPort);
            console.log(`[SensorResult] getCurrentJointsPosition | result=${JSON.stringify(result)} | type=${typeof result}`);
            return result;
        } catch (err) {
            console.error(`[SensorError] getCurrentJointsPosition | ${err.message}`);
            throw err;
        }
    }

    /**
     * Rotate the robot's joint altogether.
     * angle: in radians
     * angle_limits = {
     *     'base': (-0.6, 0.6),
     *     'shoulder': (0, 1.57),
     *     'elbow': (0, 1.57),
     *     'wrist': (-1.57, 1.57),
     *     'roll': (-3.14, 3.14),
     *     'hand': (1.08, 3.14)
     *  }
     * speed:
     * - 0.1: slow
     * - 0.25: default
     * - 0.5: fast
     * - 1.0: fastest
     * e.g. await bot.rotateJointsAltogether(0,0,1.57,0,0,3.14,0.25); // set to initial position.
     */
    async rotateJointsAltogether(base, shoulder, elbow, wrist, roll, hand, speed) {
        console.log(`[Action] rotateJointsAltogether | args=[${base}, ${shoulder}, ${elbow}, ${wrist}, ${roll}, ${hand}, ${speed}] `);
        const result = await this._sendToLocalhost('rotateJointsAltogether', [base, shoulder, elbow, wrist, roll, hand, speed]);
        console.log(`[ActionResult] rotateJointsAltogether | result=${JSON.stringify(result)}`);
        return result;
    }

    /**
     * Release the grip by opening the gripper claws.
     */
    async openGripper() {
        console.log(`[Action] openGripper`);
        const result = await this._sendToLocalhost('setGripper', [false]);
        console.log(`[ActionResult] openGripper | result=${JSON.stringify(result)}`);
        return result;
    }

    /**
     * Secure an object by closing the gripper claws.
     */
    async closeGripper() {
        console.log(`[Action] closeGripper`);
        const result = await this._sendToLocalhost('setGripper', [true]);
        console.log(`[ActionResult] closeGripper | result=${JSON.stringify(result)}`);
        return result;
    }

    /**
     * Turn on the onboard LED to provide visual feedback to the human.
     */
    async turnOnLED() {
        console.log(`[Action] turnOnLED`);
        const result = await this._sendToLocalhost('turnOnLED');
        return result;
    }

    /**
     * Turn off the onboard LED to provide visual feedback to the human.
     */
    async turnOffLED() {
        console.log(`[Action] turnOffLED`);
        const result = await this._sendToLocalhost('turnOffLED');
        return result;
    }

    /**
     * Check if an object is present in the camera's field of view.
     * Returns boolean.
     */
    async isObjectDetected(obj) {
        console.log(`[PerceptionCall] isObjectDetected`);
        try {
            const result = await this.getPerception('isObjectDetected', [obj]);
            console.log(`[PerceptionResult] isObjectDetected | value=${JSON.stringify(result)} | type=${typeof result}`);
            return result;
        } catch (err) {
            console.error(`[PerceptionError] isObjectDetected | ${err.message}`);
            throw err;
        }
    }

    /**
     * Calculate the linear distance in meters between two objects.
     * Example:
     * if (distanceResult.success && distanceResult.data < 0.7) {
     *  await bot.speakToHuman("Hello");
     * }
     */
    async distanceBetweenObjects(obj1, obj2) {
        console.log(`[PerceptionCall] distanceBetweenObjects | args=["${obj1}", "${obj2}"]`);
        const result = await this.getPerception('distanceBetweenObjects', [obj1, obj2]);
        return result;
    }

    /**
     * Start monitoring an object. This should be called before perception of any objects.
     */
    async startMonitoringObject(obj) {
        const sleep = (ms) => new Promise(res => setTimeout(res, ms));
        console.log(`[PerceptionCall] startMonitoringObject | args=["${obj}"]`);
        const result = await this.getPerception('isObjectDetected', [obj]);
        await sleep(1000);
        console.log(`[PerceptionResult] startMonitoringObject | initial_value=${JSON.stringify(result)}`);
        return result;
    }

    /**
     * Check if a human hand is present in the camera's field of view.
     * Returns boolean.
     */
    async isHandDetected() {
        console.log(`[PerceptionCall] isHandDetected`);
        try {
            const result = await this.getPerception('isHandDetected');
            console.log(`[PerceptionResult] isHandDetected | value=${JSON.stringify(result)} | type=${typeof result}`);
            return result;
        } catch (err) {
            console.error(`[PerceptionError] isHandDetected | ${err.message}`);
            throw err;
        }
    }

    /**
     * Identify the type of hand gesture being made by the human.
     * Returns string: 'none', 'pre-grasp', 'grasped'.
     */
    async handGestureType() {
        console.log(`[PerceptionCall] handGestureType`);
        try {
            const result = await this.getPerception('handGestureType');
            console.log(`[PerceptionResult] handGestureType | value=${JSON.stringify(result)} | type=${typeof result}`);
            return result;
        } catch (err) {
            console.error(`[PerceptionError] handGestureType | ${err.message}`);
            throw err;
        }
    }


    /**
     * Check the fully closeness of the robotic gripper. Checks current_j['g'] > 3.1; result.data === true if closed, result.data === false if open.
     * Usually, if after closeGripper, the gripper is fully closed. But if there's an object clenched in the gripper, it will be not fully closed.
     */
    async isGripperFullyClosed() {
        console.log(`[Sensor] isGripperFullyClosed`);
        try {
            const result = await this._send_to_robot({ type: 'GET', key: 'gripperFullyClosed' }, this.actionPort);
            console.log(`[SensorResult] isGripperFullyClosed | result=${JSON.stringify(result)} | type=${typeof result}`);
            return result;
        } catch (err) {
            console.error(`[SensorError] isGripperFullyClosed | ${err.message}`);
            throw err;
        }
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
        const wordCount = message.trim().split(/\s+/).length;
        const secondsPerWord = 60 / 175;
        const durationMs = wordCount * secondsPerWord * 1000;
        const result = await this._sendToMacOS(payload, this.audioPort);
        await sleep(durationMs);
        return result;
    }

    /**
     * Resets the robot to its home/initial configuration.
     */
    async resetPosition() {
        console.log(`[Action] resetPosition`);
        this.currentPos = { x: 0, y: 0, z: 0 };
        console.log(`[State] currentPos reset to origin`);
        const result = await this._send_to_robot(
            { type: 'ACTION', cmd: 'reset' },
            this.actionPort
        );
        console.log(`[ActionResult] resetPosition | result=${JSON.stringify(result)}`);
        return result;
    }

    /**
     * Enable Torque.
     */
    async enableTorque() {
        console.log(`[Action] enableTorque`);
        const result = await this._sendToLocalhost('enableTorque');
        console.log(`[ActionResult] enableTorque | result=${JSON.stringify(result)}`);
        return result;
    }

    /**
     * Disable Torque.
     */
    async disableTorque() {
        console.log(`[Action] disableTorque`);
        const result = await this._sendToLocalhost('disableTorque');
        console.log(`[ActionResult] disableTorque | result=${JSON.stringify(result)}`);
        return result;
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
            client.on('error', (err) => {
                console.error(`[PerceptionError] ${err.message}`);
                reject(err);
            });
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
            client.on('error', (err) => {
                console.error(`[RobotError] ${err.message}`);
                reject(err);
            });
            client.on('timeout', () => {
                console.error(`[RobotTimeout] port=${port}`);
                client.destroy();
                reject(new Error(`Timeout on robot port ${port}`));
            });
        });
    }

    // ==========================================
    // Perception Primitives -> 12346 (10.0.0.2)
    // ==========================================
    async getPerception(key, args = []) {
        const sleep = (ms) => new Promise(res => setTimeout(res, ms));
        const result = await this._sendToMacOS({ type: 'GET', key: key, args: args }, this.perceptionPort);
        console.log(`[Perception] Key: ${key}, Value: ${JSON.stringify(result)}`);
        await sleep(200);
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