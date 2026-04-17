/** 
    * Continuously monitors the distance of a specified object and handles invalid readings safely by providing feedback to the human operator.
    */
   
async function monitor_object_distance(object_name) {
    try {
        // Start monitoring the object
        await bot.startMonitoringObject(object_name);

        while (true) {
            // Measure the distance between the object and the robot
            const distance = await bot.distanceBetweenObjects(object_name, "robot");

            if (distance === -1) {
                // Handle invalid readings
                await bot.speakToHuman(`Unable to detect ${object_name}. Please ensure it is visible.`);
                await sleep(1000); // Wait before retrying
                continue;
            }

            // Announce the distance
            await bot.speakToHuman(`The distance to the ${object_name} is ${distance.toFixed(2)} meters.`);

            // Wait for a short interval before measuring again
            await sleep(1000);
        }
    } catch (error) {
        // Handle unexpected errors
        await bot.speakToHuman(`An error occurred while monitoring ${object_name}: ${error.message}`);
        await bot.resetPosition();
        return { success: false, reason: error.message };
    }
}