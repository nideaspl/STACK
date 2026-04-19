/** 
    * Logs the distance between two objects at regular intervals for a specified duration.
    */
   
async function log_distance_between_objects(object1, object2, duration) {
    const interval = 1000; // Log every 1 second
    const iterations = duration * 1000 / interval;
    for (let i = 0; i < iterations; i++) {
        const distanceResult = await bot.distanceBetweenObjects(object1, object2);
        if (distanceResult.success) {
            console.log(`Distance between ${object1} and ${object2}: ${distanceResult.data} meters`);
        } else {
            console.error('Failed to get distance');
        }
        await sleep(interval);
    }
}