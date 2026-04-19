/** 
    * Waits for a hand to appear, opens the gripper, performs a countdown, closes the gripper, and verifies the grasp is stable by checking if the gripper is fully closed.
    */
   
async function wait_for_hand_and_grasp() {
    // Wait until a hand is detected
    while (!(await bot.isHandDetected())) {
        await sleep(100); // Check every 100ms
    }

    // Open the gripper to prepare for receiving the object
    await bot.openGripper();

    // Perform a countdown to sync with the human
    await bot.countDownThreeTwoOne();

    // Close the gripper to grasp the object
    await bot.closeGripper();

    // Verify if the gripper successfully grasped the object
    const graspCheck = await bot.isGripperFullyClosed();

    if (graspCheck.data) {
        // If the gripper is fully closed, the grasp likely failed
        await bot.openGripper();
        return { success: false, message: "Failed to grasp the object." };
    } else {
        // If the gripper is not fully closed, assume the object is grasped
        return { success: true, message: "Object grasped successfully." };
    }
}