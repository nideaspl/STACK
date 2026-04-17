/** 
    * Disables torque with a countdown, waits for 10 seconds to allow manual position adjustment, and then enables torque with another countdown. Provides feedback to the user via speech.
    */
   
async function adjust_position_with_torque_control() {
    // Step 1: Disable torque with countdown
    await bot.countDownThreeTwoOne();
    await bot.disableTorque();
    await bot.speakToHuman("Torque has been disabled. You can now adjust the robot's position.");

    // Step 2: Wait for 10 seconds to allow manual adjustment
    await sleep(10000);

    // Step 3: Enable torque with countdown
    await bot.countDownThreeTwoOne();
    await bot.enableTorque();
    await bot.speakToHuman("Torque has been enabled. The robot is now locked in position.");
}