/** 
    * Receives an object with LED feedback indicating success or failure.
    */
   
async function receive_object_with_led_feedback(object_name) {
    const receiveResult = await receive_object_with_feedback(object_name);
    if (receiveResult.success) {
        await blink_led(2, 3);
    } else {
        await bot.turnOnLED();
        await sleep(3000);
        await bot.turnOffLED();
    }
}