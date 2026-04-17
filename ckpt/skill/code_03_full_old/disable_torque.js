/** 
    * This skill disables the torque, ensuring the robot is in a safe state before disabling its motors.
    */
   
async function disable_torque() {
    await bot.disableTorque();
    await bot.speakToHuman("Torque has been disabled.");
}