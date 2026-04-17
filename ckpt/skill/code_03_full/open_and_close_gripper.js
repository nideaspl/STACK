/** 
    * Opens the gripper, waits for a custom time (default 500ms), and then closes the gripper.
    */
   
async function open_and_close_gripper(waitTime = 500) {
    await bot.openGripper();
    await sleep(waitTime); // Wait for the specified time to ensure the gripper fully opens
    await bot.closeGripper();
}