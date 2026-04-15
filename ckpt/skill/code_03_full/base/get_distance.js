/**
 * Get distance between two entities in meters.
 */
async function get_distance(entityA, entityB) {
    bot.startMonitoringObjects(entityA, entityB);
    await sleep(1000);
    return await bot.distanceBetweenObjects(entityA, entityB);
}
