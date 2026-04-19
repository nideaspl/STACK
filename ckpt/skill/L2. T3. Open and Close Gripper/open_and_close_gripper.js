/** 
    * Opens the gripper and then closes it after a short delay.
    */
   
async function open_and_close_gripper() {
    try {
        await bot.openGripper();
        await sleep(500); // Wait for 500ms
        await bot.closeGripper();
        return { success: true };
    } catch (error) {
        await bot.resetPosition();
        return { success: false, error: error.message };
    }
}