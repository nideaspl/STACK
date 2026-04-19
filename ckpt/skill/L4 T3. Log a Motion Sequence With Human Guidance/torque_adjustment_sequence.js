/** 
    * Disable torque, allow joint adjustment, enable torque, log joint positions, repeat for a specified number of iterations, and replay the logged motion sequence, skipping out-of-range wrist and hand angles. Blink LED for 3 seconds at 1Hz instead of countdown. Removed speech for faster execution.
    */
   
async function torque_adjustment_sequence(iterations) {
    const loggedPositions = [];

    async function blinkLED(duration, frequency) {
        const interval = 1000 / frequency;
        const blinks = (duration * 1000) / interval;
        for (let i = 0; i < blinks; i++) {
            await bot.turnOnLED();
            await sleep(interval / 2);
            await bot.turnOffLED();
            await sleep(interval / 2);
        }
    }

    for (let i = 0; i < iterations; i++) {
        // Blink LED instead of countdown
        await blinkLED(3, 1);
        await bot.disableTorque();

        // Wait for human adjustment
        await sleep(5000); // Allow 5 seconds for adjustment

        // Blink LED instead of countdown
        await blinkLED(3, 1);
        await bot.enableTorque();

        // Log current joint positions
        const jointData = await bot.getCurrentJointsPosition();
        if (jointData.success) {
            loggedPositions.push(jointData.data);
        } else {
            await bot.resetPosition();
            return;
        }
    }

    // Replay the logged motion sequence
    for (const position of loggedPositions) {
        // Check if wrist and hand angles are within range
        if (position.t < -1.57 || position.t > 1.57 || position.g < 1.08 || position.g > 3.14) {
            continue;
        }

        await bot.rotateJointsAltogether(
            position.b,
            position.s,
            position.e,
            position.t,
            position.r,
            position.g,
            0.25 // Default speed
        );
    }
}