/** 
    * Measures the distance between the robot and the human in meters.
    */
   
async function measure_distance_human_robot() {
    await bot.startMonitoringObjects("human", "robot");
    const distance = await bot.distanceBetweenObjects("human", "robot");
    return { distance };
}