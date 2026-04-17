/** 
    * Detects whether a specified object is present in the camera's field of view.
    */
   
async function detect_object(object_name) {
    try {
        // Start monitoring the object
        await bot.startMonitoringObject(object_name);

        // Check if the object is detected
        const isDetected = await bot.isObjectDetected(object_name);

        return { success: isDetected };
    } catch (error) {
        // Handle errors and return failure
        await bot.resetPosition();
        return { success: false, reason: error.message };
    }
}