/** 
    * Performs a 3-second countdown and then enables the robot's torque.
    */
   
async function enable_torque_after_countdown() {
    await bot.countDownThreeTwoOne();
    await bot.enableTorque();
}