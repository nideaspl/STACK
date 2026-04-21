/** 
    * Disables torque, allows human adjustment for a specified time, re-enables torque, logs joint positions (validated within limits), and replays the logged positions for a specified number of iterations.
    */
   
async function torque_adjustment_sequence(iterations, adjustmentTime) {
    const loggedPositions = [];

    const angleLimits = {
        base: [-0.6, 0.6],
        shoulder: [0, 1.57],
        elbow: [0, 1.57],
        wrist: [-1.57, 1.57],
        roll: [-3.14, 3.14],
        hand: [1.08, 3.14]
    };

    function validateAngles(position) {
        return {
            b: Math.max(angleLimits.base[0], Math.min(angleLimits.base[1], position.b)),
            s: Math.max(angleLimits.shoulder[0], Math.min(angleLimits.shoulder[1], position.s)),
            e: Math.max(angleLimits.elbow[0], Math.min(angleLimits.elbow[1], position.e)),
            t: Math.max(angleLimits.wrist[0], Math.min(angleLimits.wrist[1], position.t)),
            r: Math.max(angleLimits.roll[0], Math.min(angleLimits.roll[1], position.r)),
            g: Math.max(angleLimits.hand[0], Math.min(angleLimits.hand[1], position.g))
        };
    }

    for (let i = 0; i < iterations; i++) {
        // Disable torque after countdown
        await bot.countDownThreeTwoOne();
        await bot.disableTorque();

        // Wait for human adjustment
        await bot.speakToHuman("Please adjust the joint positions now.");
        await sleep(adjustmentTime * 1000); // Allow specified seconds for adjustment

        // Enable torque after countdown
        await bot.countDownThreeTwoOne();
        await bot.enableTorque();

        // Log current joint positions
        const jointPositions = await bot.getCurrentJointsPosition();
        if (jointPositions && jointPositions.success === true) {
            loggedPositions.push(validateAngles(jointPositions.data));
        } else {
            await bot.speakToHuman("Failed to log joint positions. Resetting position.");
            await bot.resetPosition();
        }
    }

    // Replay the logged positions
    for (const position of loggedPositions) {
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