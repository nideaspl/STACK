/** 
    * Opens the gripper, performs a countdown to sync with the human, approaches a specified object, grasps it using the gripper, and verifies the grasp. Returns success or failure.
    */
   
async function receive_object(object_name, threshold = 0.2) {
    try {
        // Open the gripper to prepare for receiving the object
        await bot.openGripper();

        // Perform a countdown to sync with the human
        await bot.countDownThreeTwoOne();

        // Approach the object
        await bot.startMonitoringObjects(object_name, "robot_gripper");
        let distance = await bot.distanceBetweenObjects(object_name, "robot_gripper");

        while (distance > threshold) {
            await bot.move(10, 0, 0, 0.25); // Move forward incrementally
            distance = await bot.distanceBetweenObjects(object_name, "robot_gripper");
        }

        // Grasp the object
        await bot.closeGripper();

        // Verify the grasp
        const isGripperClosed = await bot.isGripperClosed();
        if (isGripperClosed) {
            return { success: true };
        } else {
            await bot.resetPosition();
            return { success: false, reason: "Gripper failed to close." };
        }
    } catch (error) {
        await bot.resetPosition();
        return { success: false, reason: error.message };
    }
}