/** 
    * A 30-second demonstration where the LED is controlled based on the distance between the robot and a human. The distance threshold for turning on the LED is adjustable.
    */
   
async function distance_based_light_switch_demo(threshold = 0.3) {
    // Reset position for safety
    await bot.resetPosition();

    // Start the demonstration
    const startTime = Date.now();
    const duration = 30000; // 30 seconds

    while (Date.now() - startTime < duration) {
        const distance = await bot.distanceBetweenObjects('robot', 'human');
        if (distance !== -1 && distance < threshold) {
            await bot.turnOnLED();
        } else {
            await bot.turnOffLED();
        }
        await sleep(500); // Check every 500ms
    }

    // Turn off the LED after the demonstration
    await bot.turnOffLED();
    await bot.speakToHuman("Demonstration complete.");
}