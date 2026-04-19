/** 
    * Opens and then closes the gripper, ensuring it is fully open and closed with a short delay in between.
    */
   
async function open_and_close_gripper() {
    try {
        // Open the gripper
        await bot.openGripper();
        // Wait for a short duration to ensure the gripper is fully open
        await sleep(500);

        // Close the gripper
        await bot.closeGripper();
        // Wait for a short duration to ensure the gripper is fully closed
        await sleep(500);
    } catch (error) {
        console.error("Error in open_and_close_gripper:", error);
        await bot.resetPosition();
    }
}