/** 
    * Reset the robot, receive an object, wait for 3 seconds, move to an absolute position (0, 10, 10), and release the object.
    */
   
async function reset_receive_wait_move_release(object_name) {
    // Step 1: Reset the robot's position
    await bot.resetPosition();

    // Step 2: Open the gripper and prepare to receive the object
    await bot.openGripper();
    await bot.speakToHuman(`Please place the ${object_name} in my gripper.`);
    await sleep(2000); // Wait for the user to place the object
    await bot.countDownThreeTwoOne();
    await bot.closeGripper();
    await bot.speakToHuman(`${object_name} secured.`);

    // Step 3: Wait for 3 seconds
    await sleep(3000);

    // Step 4: Move to the specified absolute position
    await bot.moveTo(0, 10, 10);

    // Step 5: Release the object
    await bot.openGripper();
    await bot.speakToHuman(`${object_name} released.`);

    return { success: true };
}