/** 
    * Turns on the LED when the distance between two entities is less than a specified threshold, and turns it off otherwise.
    */
   
async function led_control_based_on_distance(entityA, entityB, threshold) {
    await bot.resetPosition();

    while (true) {
        const distanceCheck = await is_within_distance(entityA, entityB, threshold);

        if (!distanceCheck.valid) {
            await set_led("off");
            return { success: false, reason: "Distance measurement failed." };
        }

        if (distanceCheck.isClose) {
            await set_led("on");
        } else {
            await set_led("off");
        }

        await sleep(500); // Check every 500ms
    }
}