/** 
    * Follow a human by moving forward 5 cm if they step back significantly, considering a noise threshold, for a trial duration of 20 seconds with 1-second intervals.
    */
   
async function follow_human_trial(duration = 20000, noiseThreshold = 0.05, interval = 1000) {
    await bot.resetPosition();

    const human = "human";
    const robot = "robot";

    // Start monitoring the distance between the robot and the human
    await bot.startMonitoringObjects(human, robot);

    let previousDistance = await bot.distanceBetweenObjects(human, robot);
    const startTime = Date.now();

    while (Date.now() - startTime < duration) {
        await sleep(interval); // Wait for the specified interval

        const currentDistance = await bot.distanceBetweenObjects(human, robot);

        // If the human steps back significantly (beyond noise threshold), move forward by 5 cm
        if (currentDistance - previousDistance > noiseThreshold) {
            await bot.move(50, 0, 0); // Move forward by 5 cm (50 mm)
        }

        previousDistance = currentDistance;
    }

    return { success: true, message: "Trial completed." };
}