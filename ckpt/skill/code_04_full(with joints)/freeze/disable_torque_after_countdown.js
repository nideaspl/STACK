/** 
    * Performs a 3-second countdown and then disables the robot's torque.
    */
   
async function disable_torque_after_countdown() {
    await bot.countDownThreeTwoOne();
    await bot.disableTorque();
}