/** 
    * Blink the LED at a specified rate (in Hz) for a given duration (in seconds).
    */
   
async function blink_led(rate, duration) {
    const interval = 1000 / rate; // Calculate interval in milliseconds
    const endTime = Date.now() + duration * 1000; // Calculate end time

    while (Date.now() < endTime) {
        await bot.turnOnLED(); // Turn LED on
        await sleep(interval / 2); // Wait for half the interval
        await bot.turnOffLED(); // Turn LED off
        await sleep(interval / 2); // Wait for the other half
    }
}