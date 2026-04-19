/** 
    * Say hello if the human is less than a specified distance away from the robot.
    */
   
async function greet_if_close(human_name, threshold_distance) {
    // Start monitoring the human object
    await bot.startMonitoringObject(human_name);

    // Measure the distance between the robot and the human
    const distanceResult = await bot.distanceBetweenObjects("robot", human_name);

    // Check if the distance measurement was successful and if the human is within the threshold distance
    if (distanceResult.success && distanceResult.data < threshold_distance) {
        // Say hello to the human
        await bot.speakToHuman("Hello");
    }
}