/** 
    * Opens the gripper, performs a countdown, closes the gripper, and verifies if the gripper is fully closed to deduce whether an object is clenched.
    */
   
async function receive_and_verify_object() {
    try {
        // Open the gripper to prepare for receiving the object
        await bot.openGripper();

        // Perform a countdown to sync with the human operator
        await bot.countDownThreeTwoOne();

        // Close the gripper to secure the object
        await bot.closeGripper();

        // Verify if the gripper is fully closed
        const gripperStatus = await bot.isGripperFullyClosed();

        if (gripperStatus.success) {
            if (gripperStatus.data === false) {
                return { clenched: true, message: "Object successfully clenched." };
            } else {
                return { clenched: false, message: "No object detected in the gripper." };
            }
        } else {
            await bot.resetPosition();
            return { clenched: false, message: "Failed to verify gripper status. Resetting position." };
        }
    } catch (error) {
        await bot.resetPosition();
        return { clenched: false, message: "Error occurred during operation. Resetting position." };
    }
}