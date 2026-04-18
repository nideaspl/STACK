/** 
    * Verifies whether the gripper is fully closed, indicating a secure grasp of the specified object.
    */
   
async function verify_grasp(object_name) {
    try {
        // Check if the gripper is fully closed
        const isGripperClosed = await bot.isGripperClosed();

        if (isGripperClosed) {
            await bot.speakToHuman(`The ${object_name} is securely grasped.`);
            return { success: true };
        } else {
            await bot.speakToHuman(`The ${object_name} is not securely grasped. Please adjust.`);
            return { success: false, reason: `Gripper is not fully closed on ${object_name}.` };
        }
    } catch (error) {
        await bot.resetPosition();
        return { success: false, reason: error.message };
    }
}