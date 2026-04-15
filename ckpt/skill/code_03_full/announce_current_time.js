/** 
    * Announces the current system time using the robot's speech capability.
    */
   
async function announce_current_time() {
    // Get the current system time
    const now = new Date();
    const hours = now.getHours();
    const minutes = now.getMinutes();
    const seconds = now.getSeconds();

    // Format the time into a human-readable string
    const timeString = `The current time is ${hours} hours, ${minutes} minutes, and ${seconds} seconds.`;

    // Use the robot's speech capability to announce the time
    await bot.speakToHuman(timeString);
}