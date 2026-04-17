/** 
    * Verifies if the robot has securely grasped a specified object by measuring the distance between the object and the robot. Allows a customizable threshold for verification and provides voice feedback.
    */
   
async function verify_grasp(object_name, threshold = 0.05) {
    try {
        // Start monitoring the object
        await bot.startMonitoringObject(object_name);

        // Measure the distance between the robot and the object
        const distance = await bot.distanceBetweenObjects(object_name, "robot");

        // Handle invalid distance readings
        if (distance === -1) {
            await bot.speakToHuman(`Unable to detect the ${object_name} for grasp verification. Please ensure it is visible.`);
            return { success: false, reason: "Object not detected for distance measurement." };
        }

        // Check if the distance is within the specified threshold
        if (distance < threshold) {
            await bot.speakToHuman(`The ${object_name} is securely grasped.`);
            return { success: true };
        } else {
            await bot.speakToHuman(`The ${object_name} is not securely grasped. Please adjust.`);
            return { success: false, reason: "Object is not within grasping range." };
        }
    } catch (error) {
        await bot.speakToHuman(`An error occurred while verifying the grasp of the ${object_name}.`);
        return { success: false, reason: error.message };
    }
}