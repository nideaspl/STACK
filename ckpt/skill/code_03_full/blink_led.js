/** 
    * Blinks the LED at a specified rate (in blinks per second) for a given duration (in seconds).
    */
   
async function blink_led(rate, duration) {
    // Validate the rate and duration parameters
    if (rate <= 0) {
        throw new Error("Rate must be a positive number.");
    }
    if (duration <= 0) {
        throw new Error("Duration must be a positive number.");
    }

    const interval = 1000 / rate; // Convert rate (blinks per second) to interval in milliseconds
    const endTime = Date.now() + duration * 1000; // Calculate the end time in milliseconds

    while (Date.now() < endTime) {
        await bot.turnOnLED();
        await sleep(interval / 2); // LED on for half the interval
        await bot.turnOffLED();
        await sleep(interval / 2); // LED off for half the interval
    }
}