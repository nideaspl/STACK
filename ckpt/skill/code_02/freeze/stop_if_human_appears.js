/** 
    * Stops the robot during motion if a human comes within a specified threshold distance.
    */
   
async function stop_if_human_appears(threshold) {
    // Ensure the robot is in a safe state before starting
    await bot.resetPosition();

    // Start monitoring the distance between the robot and the human
    await bot.startMonitoringObjects("human", "robot");

    // Continuously monitor the distance during motion
    while (true) {
        const distance = await bot.distanceBetweenObjects("human", "robot");

        // If the human is within the threshold, stop the robot
        if (distance < threshold) {
            await bot.speakToHuman("Stopping due to human proximity.");
            break;
        }

        // Perform a small motion step (example: move forward 1 cm)
        await bot.move(10, 0, 0);

        // Add a small delay to avoid overwhelming the system
        await sleep(100);
    }
}