/** 
    * Turns on the LED when the distance between two entities is less than a specified threshold, and turns it off otherwise. Includes logging for debugging and a timeout to prevent indefinite execution.
    */
   
async function led_control_with_logging(entityA, entityB, threshold, timeoutMs) {
    await bot.resetPosition();

    const startTime = Date.now();
    console.log("Skill started: Monitoring distance and controlling LED.");

    while (Date.now() - startTime < timeoutMs) {
        const distanceCheck = await is_within_distance(entityA, entityB, threshold);

        if (!distanceCheck.valid) {
            console.log("Distance measurement failed.");
            await set_led("off");
            return { success: false, reason: "Distance measurement failed." };
        }

        console.log(`Distance: ${distanceCheck.distance}, Is Close: ${distanceCheck.isClose}`);

        if (distanceCheck.isClose) {
            console.log("Turning LED on.");
            await set_led("on");
        } else {
            console.log("Turning LED off.");
            await set_led("off");
        }

        await sleep(500); // Check every 500ms
    }

    console.log("Timeout reached. Turning LED off.");
    await set_led("off"); // Turn off LED after timeout
    return { success: true };
}