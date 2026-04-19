/** 
    * Opens the gripper, performs a countdown, closes the gripper, and verifies if the gripper is fully closed to deduce whether an object was clenched.
    */
   
async function receive_and_verify_object() {
    try {
        // Open the gripper to receive the object
        await bot.openGripper();
        
        // Perform a countdown
        await bot.countDownThreeTwoOne();
        
        // Close the gripper to grasp the object
        await bot.closeGripper();
        
        // Verify if the gripper is fully closed
        const gripperStatus = await bot.isGripperFullyClosed();
        
        // Return the result of the verification
        return { success: true, isFullyClosed: gripperStatus.data };
    } catch (error) {
        // In case of any error, reset the robot position for safety
        await bot.resetPosition();
        return { success: false, error: error.message };
    }
}