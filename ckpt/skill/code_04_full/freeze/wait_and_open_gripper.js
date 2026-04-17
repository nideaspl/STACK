/** 
    * Waits for the human to move a specified distance away, then opens the gripper when a pre-grasp gesture is detected.
    */
   
async function wait_and_open_gripper(human_name, distance_threshold = 0.7) {
    try {
        // Start monitoring the human
        await bot.startMonitoringObject(human_name);

        // Wait until the human moves away by the specified distance
        while (true) {
            const distance = await bot.distanceBetweenObjects(human_name, "robot");

            if (distance === -1) {
                await bot.speakToHuman("Unable to detect the human. Please ensure visibility.");
                await bot.resetPosition();
                return { success: false, reason: "Human not detected." };
            }

            if (distance >= distance_threshold) {
                await bot.speakToHuman("Human is at a safe distance.");
                break;
            }

            await sleep(500); // Wait before rechecking
        }

        // Wait for the pre-grasp gesture
        while (true) {
            const gesture = await bot.handGestureType();

            if (gesture === "pre-grasp") {
                await bot.speakToHuman("Pre-grasp gesture detected. Opening gripper.");
                await bot.openGripper();
                return { success: true };
            }

            await sleep(500); // Wait before rechecking
        }
    } catch (error) {
        await bot.speakToHuman("An error occurred while waiting for the human or detecting the gesture.");
        await bot.resetPosition();
        return { success: false, reason: error.message };
    }
}