/** 
    * Continuously monitors for the appearance of a specified object and announces its presence when detected.
    */
   
async function announce_object_appearance(object_name) {
    try {
        // Start monitoring the object
        await bot.startMonitoringObject(object_name);

        while (true) {
            // Check if the object is detected
            const isDetected = await bot.isObjectDetected(object_name);

            if (isDetected) {
                // Announce the object's presence
                await bot.speakToHuman(`A ${object_name} has appeared in the scene.`);
                break; // Exit the loop after announcing
            }

            // Wait for a short interval before checking again
            await sleep(500);
        }

        return { success: true };
    } catch (error) {
        // Handle errors and return failure
        return { success: false, reason: error.message };
    }
}