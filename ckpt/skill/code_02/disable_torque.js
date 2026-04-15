/** 
    * This skill resets the robot's position and disables the torque, ensuring the robot is in a safe state before disabling its motors.
    */
   
async function disable_torque() {
    await bot.resetPosition();
    await bot.disableTorque();
    await bot.speakToHuman("Torque has been disabled.");
}