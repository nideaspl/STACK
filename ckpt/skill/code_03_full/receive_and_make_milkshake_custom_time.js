/**
 * Receives a cup and makes a milkshake for a customized duration.
 * Announces when the milkshake is ready.
 * @param {number} shakeDuration - Duration for shaking in milliseconds.
 */
async function receive_and_make_milkshake_custom_time(shakeDuration) {
    try {
        // Step 1: Receive the cup
        await bot.speakToHuman("Please hand me the cup.");
        await bot.openGripper();
        await bot.startMonitoringObjects("cup", "robot_gripper");

        let distance = await bot.distanceBetweenObjects("cup", "robot_gripper");
        while (distance > 0.2) {
            await bot.move(10, 0, 0, 0.25); // Move forward incrementally
            distance = await bot.distanceBetweenObjects("cup", "robot_gripper");
        }

        await bot.closeGripper();
        const graspSuccess = await bot.isGripperClosed();
        if (!graspSuccess) {
            await bot.speakToHuman("Failed to grasp the cup. Resetting position.");
            await bot.resetPosition();
            return { success: false, reason: "Grasp failed." };
        }

        await bot.speakToHuman("Cup received successfully.");

        // Step 2: Announce the start of the milkshake-making process
        await bot.speakToHuman("Starting the milkshake-making process. This will take some time.");

        // Step 3: Simulate making the milkshake with horizontal movement
        const startTime = Date.now();

        while (Date.now() - startTime < shakeDuration) {
            await bot.move(20, 0, 0, 0.25); // Move right
            await bot.move(-20, 0, 0, 0.25); // Move left
        }

        // Step 4: Announce that the milkshake is ready
        await bot.speakToHuman("Milkshake is ready. Enjoy!");
        return { success: true };
    } catch (error) {
        await bot.resetPosition();
        return { success: false, reason: error.message };
    }
}