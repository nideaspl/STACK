/** 
    * Receives an object using the gripper with failure detection. If the gripper is fully closed after attempting to grasp, it indicates a failure and resets the position.
    */
   
async function receive_object_with_failure_detection(object_name) {
    try {
        // Start monitoring the object
        await bot.startMonitoringObject(object_name);

        // Open the gripper to prepare for receiving
        await bot.openGripper();

        // Approach the object
        // Assuming a function approach_target exists, if not, we need to create it
        await approach_target(object_name, 0.2);

        // Close the gripper to grasp the object
        await bot.closeGripper();

        // Check if the gripper is fully closed
        const gripperStatus = await bot.isGripperFullyClosed();

        if (gripperStatus.success && gripperStatus.data === true) {
            // If the gripper is fully closed, it means the grasp failed
            await bot.speakToHuman("Failed to grasp the object. Resetting position.");
            await bot.resetPosition();
            return { success: false, message: "Grasp failed, gripper fully closed." };
        }

        // If the gripper is not fully closed, the object is successfully grasped
        await bot.speakToHuman("Object successfully grasped.");
        return { success: true, message: "Object successfully grasped." };

    } catch (error) {
        // In case of any error, reset the position
        await bot.resetPosition();
        return { success: false, message: "Error occurred: " + error.message };
    }
}