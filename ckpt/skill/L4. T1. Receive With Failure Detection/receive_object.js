/** 
    * Receive an object from a human with gripper-based failure detection. The robot approaches the object, opens the gripper, performs a countdown, closes the gripper, and checks if the grasp was successful by verifying if the gripper is not fully closed. If the grasp fails, the robot resets its position.
    */
   
async function receive_object(object_name, threshold) {
    // Start monitoring the object
    await bot.startMonitoringObject(object_name);

    // Approach the object until within the threshold distance
    let distanceResult = await bot.distanceBetweenObjects('robot', object_name);
    while (distanceResult.success && distanceResult.data > threshold) {
        await bot.move(10, 0, 0, 0.25); // Move forward by 1 cm
        distanceResult = await bot.distanceBetweenObjects('robot', object_name);
    }

    // Open the gripper
    await bot.openGripper();

    // Perform a countdown
    await bot.countDownThreeTwoOne();

    // Close the gripper to grasp the object
    await bot.closeGripper();

    // Check if the gripper is fully closed
    const gripperStatus = await bot.isGripperFullyClosed();
    if (gripperStatus.success && gripperStatus.data === true) {
        // If fully closed, it means the grasp failed
        await bot.speakToHuman("Grasp failed, resetting position.");
        await bot.resetPosition();
        return { success: false, message: "Grasp failed." };
    }

    // If not fully closed, the grasp was successful
    await bot.speakToHuman("Grasp successful.");
    return { success: true, message: "Grasp successful." };
}