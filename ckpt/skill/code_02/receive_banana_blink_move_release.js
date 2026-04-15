/** 
    * Receive a banana, blink LED twice, move backward 5cm, and release the banana.
    */
   
async function receive_banana_blink_move_release() {
    // Step 1: Reset position and receive the banana
    await bot.resetPosition();
    await bot.openGripper();
    await bot.speakToHuman("Please place the banana in my gripper.");
    await sleep(2000);
    await bot.countDownThreeTwoOne();
    await bot.closeGripper();
    await bot.speakToHuman("Banana secured.");

    // Step 2: Blink LED twice
    for (let i = 0; i < 2; i++) {
        await bot.turnOnLED();
        await sleep(500); // LED on for 500ms
        await bot.turnOffLED();
        await sleep(500); // LED off for 500ms
    }

    // Step 3: Move backward 5 cm
    await bot.move(-50, 0, 0);

    // Step 4: Release the banana
    await bot.openGripper();
    await bot.speakToHuman("Banana released.");

    return { success: true };
}