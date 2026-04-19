/** 
    * Opens the gripper for 3 seconds and then closes it.
    */
   
async function open_and_close_gripper() {
    await bot.openGripper();
    await sleep(3000); // Wait for 3 seconds
    await bot.closeGripper();
}