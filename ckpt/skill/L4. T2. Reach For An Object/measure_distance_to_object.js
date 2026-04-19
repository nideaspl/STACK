/** 
    * Measures the distance between the robot and a specified object, returning the distance in meters.
    */
   
async function measure_distance_to_object(object_name) {
    const distanceResult = await bot.distanceBetweenObjects("robot", object_name);

    if (distanceResult.success) {
        return { success: true, distance: distanceResult.data };
    } else {
        return { success: false, error: `Failed to measure distance to ${object_name}.` };
    }
}