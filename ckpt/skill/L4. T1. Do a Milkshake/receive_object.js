/** 
    * Safely receive an object from a user by opening the gripper, performing a countdown, detecting, and grasping it.
    */
   
async function receive_object(object_name, threshold = 0.2) {
    // Open the gripper to prepare for receiving the object
    await bot.openGripper();

    // Perform a countdown to signal readiness
    await bot.countDownThreeTwoOne();

    // Check if the object is detected
    const detectionResult = await bot.isObjectDetected(object_name);
    if (!detectionResult) {
        await bot.resetPosition();
        return { success: false, error: "Object not detected." };
    }

    // Move closer to the object manually
    let distance = threshold + 1; // Initialize with a value greater than threshold
    while (distance > threshold) {
        const distanceResult = await bot.distanceBetweenObjects("robot", object_name);
        if (!distanceResult.success) {
            await bot.resetPosition();
            return { success: false, error: "Failed to measure distance to the object." };
        }
        distance = distanceResult.data;
        if (distance > threshold) {
            await bot.move(10, 0, 0, 0.25); // Move forward incrementally
        }
    }

    // Attempt to grasp the object
    const graspResult = await bot.closeGripper();
    if (!graspResult.success) {
        await bot.resetPosition();
        return { success: false, error: "Failed to grasp the object." };
    }

    return { success: true };
}