/** 
    * Move in a triangular pattern for a specified number of iterations while pausing if a human comes closer than a specified threshold.
    */
   
async function triangle_with_pause(threshold = 0.4, iterations = 3) {
    // Reset the robot's position to ensure a safe start
    await bot.resetPosition();

    // Start monitoring the distance between the robot and the human
    await bot.startMonitoringObjects("human", "robot");

    // Define the triangular motion steps
    const steps = [
        { x: 50, y: 0, z: 0 },
        { x: -25, y: 43.3, z: 0 },
        { x: -25, y: -43.3, z: 0 }
    ];

    for (let i = 0; i < iterations; i++) {
        for (const step of steps) {
            // Check for human proximity before each step
            const distance = await bot.distanceBetweenObjects("human", "robot");
            if (distance !== null && distance < threshold) {
                await bot.speakToHuman("Pausing due to human proximity.");
                while (true) {
                    const newDistance = await bot.distanceBetweenObjects("human", "robot");
                    if (newDistance === null || newDistance >= threshold) {
                        await bot.speakToHuman("Resuming motion.");
                        break;
                    }
                    await sleep(100); // Wait before rechecking
                }
            }

            // Perform the motion step
            await bot.move(step.x, step.y, step.z);
            await sleep(1000); // Allow time for the motion to complete
        }
    }

    await bot.speakToHuman("Triangle motion completed for all iterations.");
}