/** 
    * Measures and reports the distance between two specified objects. Ensures both objects are monitored before measurement.
    */
   
async function measure_distance_between_objects(object1, object2) {
    await bot.startMonitoringObject(object1);
    await bot.startMonitoringObject(object2);

    const distance = await bot.distanceBetweenObjects(object1, object2);

    if (distance === -1) {
        return { success: false, reason: "Objects not detected in the field of view." };
    }

    return { success: true, distance: distance };
}