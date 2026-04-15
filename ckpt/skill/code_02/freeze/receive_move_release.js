/** 
    * Receive an object, move forward 10 cm, hold it for a specified duration, and release it.
    */
   
async function receive_move_release(object_name, hold_duration = 5000) {
    // Step 1: Reset position and prepare to receive the object
    await bot.resetPosition();
    await bot.openGripper();
    await bot.speakToHuman(`Please place the ${object_name} in my gripper.`);
    await sleep(2000);
    await bot.countDownThreeTwoOne();
    await bot.closeGripper();
    await bot.speakToHuman(`${object_name} secured.`);

    // Step 2: Move forward 10 cm
    await bot.move(100, 0, 0);

    // Step 3: Hold the object for the specified duration
    await sleep(hold_duration);

    // Step 4: Release the object
    await bot.openGripper();
    await bot.speakToHuman(`${object_name} released.`);

    return { success: true };
}