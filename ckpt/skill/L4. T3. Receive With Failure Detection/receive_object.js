/** 
    * Receive an object from a human with gripper-based failure detection. The robot opens the gripper, performs a countdown, approaches the object, attempts to grasp it, and checks if the grasp was successful. If the gripper is fully closed, it indicates a failure, and the robot resets its position.
    */
   
async function receive_object(object_name, threshold) {
    // Start monitoring the object
    await bot.startMonitoringObject(object_name);

    // Open the gripper before approaching the object
    await bot.openGripper();

    // Perform a countdown to sync with the human
    await bot.countDownThreeTwoOne();

    // Approach the object until within the threshold distance
    let distanceResult = await bot.distanceBetweenObjects('robot', object_name);
    while (distanceResult.success && distanceResult.data > threshold) {
        await bot.move(10, 0, 0, 0.25); // Move forward by 1 cm
        distanceResult = await bot.distanceBetweenObjects('robot', object_name);
    }

    // Close the gripper to grasp the object
    await bot.closeGripper();

    // Check if the gripper is fully closed
    const gripperStatus = await bot.isGripperFullyClosed();
    if (gripperStatus.success && gripperStatus.data === true) {
        // If fully closed, it means the object was not grasped
        await bot.speakToHuman("Failed to grasp the object. Resetting position.");
        await bot.resetPosition();
        return { success: false, message: "Grasp failed." };
    }

    // Successfully grasped the object
    await bot.speakToHuman("Object grasped successfully.");
    return { success: true, message: "Grasp successful." };
}