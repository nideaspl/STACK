/** 
    * Makes a milkshake with time announcements. Announces the start time, calculates and announces the completion time, performs a shaking motion using hold_and_shake, and beeps when the process ends.
    */
   
async function make_milkshake_with_time(current_time, duration_seconds) {
    // Announce the start time
    await bot.speakToHuman(`Starting the milkshake process at ${current_time}.`);

    // Calculate the completion time
    const [time, period] = current_time.split(' ');
    const [hours, minutes] = time.split(':').map(Number);
    const isPM = period.toLowerCase() === 'pm';

    let totalMinutes = hours * 60 + minutes + (isPM && hours !== 12 ? 720 : 0) + Math.ceil(duration_seconds / 60);
    const endHours = Math.floor(totalMinutes / 60) % 12 || 12;
    const endMinutes = totalMinutes % 60;
    const endPeriod = totalMinutes >= 720 && totalMinutes < 1440 ? 'pm' : 'am';

    const completion_time = `${endHours}:${endMinutes.toString().padStart(2, '0')} ${endPeriod}`;

    // Announce the completion time
    await bot.speakToHuman(`The milkshake will be ready at ${completion_time}.`);

    // Perform the milkshake-making process using hold_and_shake
    const object_name = "milkshake_container"; // Example object name
    const amplitude = 10; // Example amplitude for shaking motion
    const speed = 0.5; // Example speed for shaking motion
    await hold_and_shake(object_name, amplitude, speed, duration_seconds);

    // Beep to signal completion
    await bot.turnOnLED();
    await sleep(3000); // Keep LED on for 3 seconds
    await bot.turnOffLED();

    // Announce completion
    await bot.speakToHuman(`The milkshake is ready!`);
}