/** 
    * Detects a specified object and measures its distance to the robot gripper.
    */
   
async function detect_and_measure_distance(object_name) {
    try {
        // Start monitoring the object and the robot gripper
        await bot.startMonitoringObjects(object_name, "robot_gripper");

        // Measure the distance between the object and the robot gripper
        const distance = await bot.distanceBetweenObjects(object_name, "robot_gripper");

        return { success: true, distance: distance };
    } catch (error) {
        // Handle any errors during detection or measurement
        await bot.resetPosition();
        return { success: false, reason: error.message };
    }
}