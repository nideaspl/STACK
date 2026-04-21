/** 
    * Adjust joint positions with countdowns, log them, and return the logged positions. Parameters include number of positions and adjustment duration.
    */
   
async function adjust_and_log_joint_positions(iterations, adjustmentDuration) {
    const loggedPositions = [];
    for (let i = 0; i < iterations; i++) {
        // Countdown before disabling torque
        await bot.countDownThreeTwoOne();
        await bot.disableTorque();

        // Wait for manual adjustment
        await sleep(adjustmentDuration);

        // Countdown before enabling torque
        await bot.countDownThreeTwoOne();
        await bot.enableTorque();

        // Log current joint positions
        const jointPositions = await bot.getCurrentJointsPosition();
        if (jointPositions.success) {
            loggedPositions.push(jointPositions.data);
        } else {
            await bot.resetPosition();
            throw new Error("Failed to get joint positions.");
        }
    }
    return loggedPositions;
}