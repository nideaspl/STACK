/** 
    * Disables torque, allows human adjustment, logs joint positions, and replays the logged positions for a specified number of iterations.
    */
   
async function adjust_and_log_joint_positions(iterations) {
    const loggedPositions = [];

    for (let i = 0; i < iterations; i++) {
        // Disable torque after countdown
        await bot.countDownThreeTwoOne();
        await bot.disableTorque();

        // Wait for human adjustment
        await bot.countDownThreeTwoOne();
        await bot.enableTorque();

        // Log current joint positions
        const jointData = await bot.getCurrentJointsPosition();
        if (jointData.success) {
            loggedPositions.push(jointData.data);
        } else {
            await bot.resetPosition();
            throw new Error("Failed to retrieve joint positions.");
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