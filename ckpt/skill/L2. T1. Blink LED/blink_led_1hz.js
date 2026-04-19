/** 
    * Blink the LED at a frequency of 1Hz for a specified duration in seconds.
    */
   
async function blink_led_1hz(duration) {
    const interval = 1000; // 1Hz = 1000ms
    const cycles = Math.floor(duration * 1000 / interval);

    for (let i = 0; i < cycles; i++) {
        await bot.turnOnLED();
        await sleep(interval / 2); // LED on for half the cycle
        await bot.turnOffLED();
        await sleep(interval / 2); // LED off for half the cycle
    }
}