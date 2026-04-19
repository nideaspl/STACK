/** 
    * Logs the distance between the robot gripper and a specified object for a given duration.
    */
   
async function log_distance_to_object(object_name, duration_s) {
    const startTime = Date.now();
    const endTime = startTime + duration_s * 1000;

    while (Date.now() < endTime) {
        const distanceResult = await bot.distanceBetweenObjects("gripper", object_name);
        if (distanceResult.success) {
            console.log(`Distance to ${object_name}: ${distanceResult.data} meters`);
        } else {
            console.error(`Failed to measure distance to ${object_name}`);
        }
        await sleep(500); // Log every 500ms
    }
}