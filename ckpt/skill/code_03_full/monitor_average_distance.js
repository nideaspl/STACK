/** 
    * Continuously monitor the distance between the robot and a specified object, calculate the mean average over a given time period, and provide speech feedback.
    */
   
async function monitor_average_distance(object_name, max_valid_distance, interval_ms, averaging_period_ms) {
    let monitoring = true;
    const readings = [];
    const max_readings = Math.floor(averaging_period_ms / interval_ms);

    // Start monitoring the object and robot
    await bot.startMonitoringObjects(object_name, "robot");

    while (monitoring) {
        try {
            const distance = await bot.distanceBetweenObjects(object_name, "robot");

            // Validate the distance
            if (distance !== null && !isNaN(distance) && distance >= 0 && distance <= max_valid_distance) {
                readings.push(distance);
                console.log(`Valid distance: ${distance} meters`);
            } else {
                console.log("Invalid distance reading detected.");
            }

            // If we have enough readings for the averaging period
            if (readings.length >= max_readings) {
                const sum = readings.reduce((acc, val) => acc + val, 0);
                const mean = sum / readings.length;
                console.log(`Mean average distance: ${mean.toFixed(2)} meters`);
                await bot.speakToHuman(`The mean average distance to the ${object_name} is ${mean.toFixed(2)} meters.`);

                // Clear readings for the next period
                readings.length = 0;
            }
        } catch (error) {
            console.error("Error while monitoring distance:", error);
            monitoring = false;
            await bot.speakToHuman("An error occurred while monitoring distance. Resetting position.");
            await bot.resetPosition(); // Safety reset
        }

        // Wait for the specified interval before the next reading
        await sleep(interval_ms);
    }
}