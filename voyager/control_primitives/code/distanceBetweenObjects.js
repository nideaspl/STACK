async function distanceBetweenObjects(obj1, obj2) {
    // Returns distance in millimeters between two specified objects
    return await bot.getDistance(obj1, obj2);
}