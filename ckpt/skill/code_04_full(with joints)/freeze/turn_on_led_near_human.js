/** 
    * Turns on the LED when a human is closer than the specified threshold distance in meters, and turns it off otherwise.
    */
   
async function turn_on_led_near_human(threshold) {
    while (true) {
        const distance = await bot.distanceBetweenObjects("human", "robot");
        if (distance < threshold) {
            await bot.turnOnLED();
        } else {
            await bot.turnOffLED();
        }
        await sleep(500); // Check every 500ms
    }
}