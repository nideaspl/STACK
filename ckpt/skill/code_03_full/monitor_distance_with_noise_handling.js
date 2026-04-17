/** 
    * Monitors the distance between a specified object and the robot, filters out invalid readings (noise), and logs valid distances.
    */
   
async function monitor_distance_with_noise_handling(object_name, max_duration = 30000, noise_threshold = 0.1) {
    try {
        // Start monitoring the distance between the specified object and the robot
        await bot.startMonitoringObjects(object_name, "robot");

        const startTime = Date.now();

        while (Date.now() - startTime < max_duration) {
            // Measure the distance between the object and the robot
            const distance = await bot.distanceBetweenObjects(object_name, "robot");

            // Check if the distance is valid (not noise)
            if (distance > 0 && distance < noise_threshold) {
                console.warn(`Noise detected: ${distance} meters. Ignoring this reading.`);
            } else {
                console.log(`Valid distance: ${distance.toFixed(2)} meters.`);
            }

            // Wait for a short duration before the next measurement
            await sleep(100);
        }

        console.log("Monitoring completed.");
    } catch (error) {
        console.error("Error in monitoring distance:", error);
        await bot.resetPosition(); // Reset the robot's position in case of failure
    }
}