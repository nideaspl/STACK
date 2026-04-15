/** 
    * Approach a specified target until the distance is less than the given threshold.
    */
   
async function approach_target(object_name, threshold) {
    await bot.resetPosition();

    while (true) {
        const distance = await bot.distanceBetweenObjects(object_name, "robot");

        if (distance < threshold) {
            return { success: true, message: `Approached ${object_name} within ${threshold} meters.` };
        }

        // Move forward slightly (e.g., 2 cm)
        await bot.move(20, 0, 0);
        await sleep(500); // Allow time for perception to update
    }
}