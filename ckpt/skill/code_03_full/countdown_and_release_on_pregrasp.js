/** 
    * Performs a countdown, waits for the human to leave a 0.7-meter radius, and releases the gripper when the 'pre-grasp' gesture is detected.
    */
   
async function countdown_and_release_on_pregrasp(threshold = 0.7) {
    try {
        // Step 1: Perform a countdown to sync with the human
        await bot.countDownThreeTwoOne();

        // Step 2: Monitor the distance between the human and the robot
        let distance = await bot.distanceBetweenObjects("human", "robot");
        while (distance <= threshold) {
            distance = await bot.distanceBetweenObjects("human", "robot");
            await sleep(100); // Check every 100ms
        }

        // Step 3: Continuously check for the "pre-grasp" gesture
        let gesture = await bot.handGestureType();
        while (gesture !== "pre-grasp") {
            gesture = await bot.handGestureType();
            await sleep(100); // Check every 100ms
        }

        // Step 4: Release the gripper when the "pre-grasp" gesture is detected
        await bot.openGripper();

    } catch (error) {
        // Handle any errors and reset the robot position
        await bot.resetPosition();
        throw new Error(`Failed to execute countdown_and_release_on_pregrasp: ${error.message}`);
    }
}