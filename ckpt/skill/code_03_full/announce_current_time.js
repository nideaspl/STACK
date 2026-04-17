/** 
    * Announces the current system time using the robot's speech capability.
    */
   
async function announce_current_time() {
    const now = new Date();
    const hours = now.getHours();
    const minutes = now.getMinutes();
    const seconds = now.getSeconds();
    const timeString = `The current time is ${hours} hours, ${minutes} minutes, and ${seconds} seconds.`;
    await bot.speakToHuman(timeString);
}