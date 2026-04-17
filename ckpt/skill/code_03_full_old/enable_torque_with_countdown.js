/**
 * Enables the robot's torque after performing a vocal 3-2-1 countdown, with a prior message to the human for cooperation.
 */
async function enable_torque_with_countdown() {
    // Notify the human about the upcoming action
    await bot.speakToHuman("I am about to enable the torque. Please ensure it is safe to proceed.");

    // Perform a vocal countdown
    await bot.countDownThreeTwoOne();

    // Enable the torque
    await bot.enableTorque();

    // Notify the human
    await bot.speakToHuman("Torque has been enabled.");
}