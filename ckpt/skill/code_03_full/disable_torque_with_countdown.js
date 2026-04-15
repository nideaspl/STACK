/**
 * Disables the robot's torque after performing a vocal 3-2-1 countdown, with a prior message to the human for cooperation.
 */
async function disable_torque_with_countdown() {
    // Notify the human about the upcoming action
    await bot.speakToHuman("I am about to disable the torque. Please ensure it is safe to proceed.");

    // Perform a vocal countdown
    await bot.countDownThreeTwoOne();

    // Disable the torque
    await bot.disableTorque();

    // Notify the human
    await bot.speakToHuman("Torque has been disabled.");
}