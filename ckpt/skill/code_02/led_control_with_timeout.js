/** 
    * Turns on the LED when the distance between two entities is less than a specified threshold, and turns it off otherwise. Includes a timeout to prevent indefinite execution.
    */
   
async function led_control_with_timeout(entityA, entityB, threshold, timeoutMs) {
    await bot.resetPosition();

    const startTime = Date.now();

    while (Date.now() - startTime < timeoutMs) {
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

    await set_led("off"); // Turn off LED after timeout
    return { success: true };
}