/** 
    * Opens and then closes the gripper with a short delay in between to ensure full operation.
    */
   
async function open_and_close_gripper() {
    // Open the gripper
    await bot.openGripper();
    // Wait for a short duration to ensure the gripper is fully open
    await sleep(500);
    
    // Close the gripper
    await bot.closeGripper();
    // Wait for a short duration to ensure the gripper is fully closed
    await sleep(500);
}