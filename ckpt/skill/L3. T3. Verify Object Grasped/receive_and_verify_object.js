/** 
    * Opens the gripper, performs a countdown, closes the gripper, and verifies if an object is clenched based on gripper status.
    */
   
async function receive_and_verify_object() {
    try {
        // Open the gripper to prepare for receiving the object
        await bot.openGripper();

        // Perform a countdown to sync with the human
        await bot.countDownThreeTwoOne();

        // Close the gripper to secure the object
        await bot.closeGripper();

        // Verify if the gripper is fully closed
        const gripperStatus = await bot.isGripperFullyClosed();

        // Return structured result
        if (gripperStatus.success) {
            return {
                clenched: !gripperStatus.data,
                message: gripperStatus.data ? "No object detected." : "Object successfully clenched."
            };
        } else {
            return {
                clenched: false,
                message: "Failed to verify gripper status."
            };
        }
    } catch (error) {
        // Safety reset in case of failure
        await bot.resetPosition();
        return {
            clenched: false,
            message: "Error occurred during operation: " + error.message
        };
    }
}