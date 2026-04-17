/** 
    * Speaks the current system time in a natural, conversational format using text-to-speech.
    */
   
async function speak_current_time_naturally() {
    const now = new Date();
    const hours = now.getHours();
    const minutes = now.getMinutes();

    const formattedHours = hours % 12 || 12; // Convert to 12-hour format
    const period = hours >= 12 ? 'PM' : 'AM';
    const timeString = `It's currently ${formattedHours}:${minutes < 10 ? '0' + minutes : minutes} ${period}.`;

    await bot.speakToHuman(timeString);
}