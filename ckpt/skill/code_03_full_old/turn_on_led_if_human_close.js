/** 
    * Turns on the LED when a human is closer than the specified threshold distance, and turns it off otherwise.
    */
   
async function turn_on_led_if_human_close(threshold) {
    while (true) {
        const distanceResult = await is_within_distance("human", "robot", threshold);

        if (distanceResult.valid && distanceResult.isClose) {
            await set_led("on");
        } else {
            await set_led("off");
        }

        await sleep(500); // Check periodically
    }
}