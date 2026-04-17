/** 
    * Opens the gripper, provides voice feedback, performs a countdown, and grasps the specified object safely.
    */
   
async function receive_object_with_feedback(object_name) {
    try {
        // Step 1: Open the gripper
        await bot.openGripper();

        // Step 2: Provide voice feedback
        await bot.speakToHuman(`I am ready to receive the ${object_name}.`);

        // Step 3: Perform a countdown
        await bot.countDownThreeTwoOne();

        // Step 4: Close the gripper to grasp the object
        await bot.closeGripper();

        // Step 5: Confirm grasp
        const isGripperClosed = await bot.isGripperClosed();
        if (isGripperClosed) {
            await bot.speakToHuman(`I have successfully grasped the ${object_name}.`);
            return { success: true };
        } else {
            await bot.speakToHuman(`Failed to grasp the ${object_name}. Please try again.`);
            return { success: false, reason: "Gripper did not close properly." };
        }
    } catch (error) {
        await bot.speakToHuman(`An error occurred while trying to receive the ${object_name}.`);
        await bot.resetPosition();
        return { success: false, reason: error.message };
    }
}