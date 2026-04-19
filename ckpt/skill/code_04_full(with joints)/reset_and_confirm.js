/** 
    * Resets the robot to its default position and verbally confirms completion.
    */
   
async function reset_and_confirm() {
    await bot.resetPosition();
    await bot.speakToHuman('Reset to default position completed.');
}