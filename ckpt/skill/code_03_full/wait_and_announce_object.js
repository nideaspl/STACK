/** 
    * Waits until a specified object is detected and announces its detection via speech.
    */
   
async function wait_and_announce_object(object_name) {
    try {
        // Start monitoring the specified object
        await bot.startMonitoringObjects(object_name, "robot_gripper");

        let objectDetected = false;

        // Continuously check for the object's presence
        while (!objectDetected) {
            try {
                const distance = await bot.distanceBetweenObjects(object_name, "robot_gripper");
                if (distance > 0) {
                    objectDetected = true;
                }
            } catch (error) {
                // If the object is not detected, keep waiting
                await sleep(500); // Check every 500ms
            }
        }

        // Announce the detection of the object
        await bot.speakToHuman(`${object_name} detected.`);
        return { success: true };
    } catch (error) {
        await bot.resetPosition();
        return { success: false, reason: error.message };
    }
}