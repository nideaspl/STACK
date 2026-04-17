/** 
    * Approaches a specified object until within a threshold distance, opens the gripper, and announces 'Reached' to the human.
    */
   
async function approach_and_open_gripper(object_name, threshold = 0.2) {
    try {
        // Start monitoring the object and the robot gripper
        await bot.startMonitoringObjects(object_name, "robot_gripper");

        // Approach the object until within the threshold distance
        let distance = await bot.distanceBetweenObjects(object_name, "robot_gripper");
        while (distance > threshold) {
            await bot.move(10, 0, 0, 0.25); // Move forward incrementally
            distance = await bot.distanceBetweenObjects(object_name, "robot_gripper");
        }

        // Open the gripper
        await bot.openGripper();

        // Announce that the robot has reached the object
        await bot.speakToHuman("Reached");

        return { success: true };
    } catch (error) {
        // Handle any errors and reset the robot position
        await bot.resetPosition();
        return { success: false, reason: error.message };
    }
}