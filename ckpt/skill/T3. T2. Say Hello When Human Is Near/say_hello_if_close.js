/** 
    * Say hello to the human if they are closer than a specified threshold distance.
    */
   
async function say_hello_if_close(human_name, threshold_distance) {
    // Start monitoring the human object
    await bot.startMonitoringObject(human_name);

    // Measure the distance between the robot and the human
    const distanceResult = await bot.distanceBetweenObjects("robot", human_name);

    // Check if the distance measurement was successful
    if (distanceResult.success) {
        // If the human is within the threshold distance, say hello
        if (distanceResult.data < threshold_distance) {
            await bot.speakToHuman("Hello");
        }
    } else {
        // If distance measurement fails, reset the robot position for safety
        await bot.resetPosition();
    }
}