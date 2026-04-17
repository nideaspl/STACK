/** 
    * Performs a 3-2-1 countdown and disables torque. Provides feedback to the user via speech.
    */
   
async function disable_torque_with_countdown() {
    // Perform a 3-2-1 countdown
    await bot.countDownThreeTwoOne();

    // Disable torque after the countdown
    await bot.disableTorque();

    // Provide feedback to the user
    await bot.speakToHuman("Torque has been disabled.");
}