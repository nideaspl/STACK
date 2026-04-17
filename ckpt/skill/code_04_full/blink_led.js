/** 
    * Blinks the LED at a specified frequency (Hz) for a given duration (seconds).
    */
   
async function blink_led(frequency, duration) {
    const interval = 1000 / frequency; // Calculate interval in milliseconds
    const cycles = Math.floor((duration * 1000) / interval); // Total cycles

    for (let i = 0; i < cycles; i++) {
        await bot.turnOnLED();
        await sleep(interval / 2); // LED on for half the interval
        await bot.turnOffLED();
        await sleep(interval / 2); // LED off for half the interval
    }
}