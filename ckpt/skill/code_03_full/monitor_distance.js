/** 
    * Continuously monitor the distance between the robot and a specified object, filtering out invalid readings and handling errors safely.
    */
   
async function monitor_distance(object_name, max_valid_distance, interval_ms) {
    let monitoring = true;

    // Start monitoring the object and robot
    await bot.startMonitoringObjects(object_name, "robot");

    while (monitoring) {
        try {
            const distance = await bot.distanceBetweenObjects(object_name, "robot");

            // Validate the distance
            if (distance === null || isNaN(distance) || distance < 0 || distance > max_valid_distance) {
                console.log("Invalid distance reading detected.");
            } else {
                console.log(`Valid distance: ${distance} meters`);
            }
        } catch (error) {
            console.error("Error while monitoring distance:", error);
            monitoring = false;
            await bot.resetPosition(); // Safety reset
        }

        // Wait for the specified interval before the next reading
        await sleep(interval_ms);
    }
}