/** 
    * Receives an object from a human by detecting a hand, waiting for a pre-grasp gesture, and closing the gripper to secure the object.
    */
   
async function receive_object(object_name, threshold) {
    // Start monitoring the object
    await bot.startMonitoringObject(object_name);

    // Wait until a hand is detected
    while (!(await bot.isHandDetected())) {
        await sleep(100); // Check every 100ms
    }

    // Wait until the hand gesture is "pre-grasp"
    while ((await bot.handGestureType()) !== "pre-grasp") {
        await sleep(100); // Check every 100ms
    }

    // Close the gripper to grasp the object
    await bot.closeGripper();

    // Verify if the gripper successfully grasped the object
    const graspCheck = await bot.isGripperFullyClosed();

    if (!graspCheck.data) {
        // If the gripper is not fully closed, assume the object is grasped
        return { success: true, message: "Object grasped successfully." };
    } else {
        // If the gripper is fully closed, the grasp likely failed
        await bot.openGripper();
        return { success: false, message: "Failed to grasp the object." };
    }
}