/** 
    * Controls the LED based on the distance to a human. Turns on the LED if the distance is less than a specified threshold, otherwise turns it off.
    */
   
async function control_led_by_distance(threshold = 0.5) {
    const distance = await get_distance_to_human();
    if (distance !== -1 && distance < threshold) {
        await bot.turnOnLED();
    } else {
        await bot.turnOffLED();
    }
}