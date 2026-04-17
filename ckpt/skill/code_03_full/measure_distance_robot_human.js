/** 
    * Measures the distance between the robot and the human, communicates it via speech, and returns the distance in meters.
    */
   
async function measure_distance_robot_human() {
    await bot.startMonitoringObjects("robot", "human");
    const distance = await bot.distanceBetweenObjects("robot", "human");
    await bot.speakToHuman(`The distance between the robot and the human is ${distance.toFixed(2)} meters.`);
    return distance;
}