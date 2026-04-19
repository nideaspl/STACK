/** 
    * Blink the LED at a frequency of 1Hz for a specified duration in seconds.
    */
   
async function blink_led_1hz(duration) {
    const interval = 500; // 500 ms for 1Hz blinking
    const endTime = Date.now() + duration * 1000; // Convert seconds to milliseconds

    while (Date.now() < endTime) {
        await bot.turnOnLED();
        await sleep(interval);
        await bot.turnOffLED();
        await sleep(interval);
    }
}