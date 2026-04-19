/** 
    * Performs a 3-2-1 countdown and then enables torque on the robot.
    */
   
async function countdown_and_enable_torque() {
    await bot.countDownThreeTwoOne();
    await bot.enableTorque();
}