/** 
    * Monitors the distance between the robot and a human for a custom duration. Turns on the LED when the human is closer than a specified threshold (default 0.9 meters).
    */
   
async function monitor_human_proximity_custom(threshold = 0.9, duration = 10000) {
    try {
        // Start monitoring the distance between the robot and the human
        await bot.startMonitoringObjects("human", "robot");

        const startTime = Date.now();

        while (Date.now() - startTime < duration) {
            // Get the current distance between the human and the robot
            const distance = await bot.distanceBetweenObjects("human", "robot");

            if (distance < threshold) {
                // Turn on the LED if the human is closer than the threshold
                await bot.turnOnLED();
            } else {
                // Turn off the LED if the human is farther than or equal to the threshold
                await bot.turnOffLED();
            }

            // Wait for a short duration before checking again
            await sleep(100);
        }

        // Turn off the LED after the monitoring duration ends
        await bot.turnOffLED();
    } catch (error) {
        console.error("Error in monitoring human proximity:", error);
        await bot.resetPosition(); // Reset the robot's position in case of failure
    }
}