/** 
    * Performs a 3-2-1 countdown and enables torque. Provides feedback to the user via speech.
    */
   
async function enable_torque_with_countdown() {
    // Perform a 3-2-1 countdown
    await bot.countDownThreeTwoOne();

    // Enable torque after the countdown
    await bot.enableTorque();

    // Provide feedback to the user
    await bot.speakToHuman("Torque has been enabled.");
}