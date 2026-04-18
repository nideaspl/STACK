/** 
    * Approaches a specified object until it is within a given distance threshold and opens the gripper.
    */
   
async function approach_and_open_gripper(object_name, threshold = 0.15, step_size = 50, speed = 0.25) {
    try {
        // Start monitoring the object
        await bot.startMonitoringObject(object_name);

        while (true) {
            // Measure the distance between the robot and the object
            const distance = await bot.distanceBetweenObjects(object_name, "robot");

            // Handle invalid distance readings
            if (distance === -1) {
                await bot.speakToHuman(`Unable to detect the ${object_name}. Please ensure it is visible.`);
                await bot.resetPosition();
                return { success: false, reason: "Object not detected." };
            }

            // Check if the distance is within the threshold
            if (distance <= threshold) {
                await bot.speakToHuman(`The ${object_name} is within the threshold distance.`);
                await bot.openGripper();
                return { success: true };
            }

            // Move closer to the object
            await bot.move(step_size, 0, 0, speed);
        }
    } catch (error) {
        await bot.speakToHuman(`An error occurred while approaching the ${object_name}.`);
        await bot.resetPosition();
        return { success: false, reason: error.message };
    }
}