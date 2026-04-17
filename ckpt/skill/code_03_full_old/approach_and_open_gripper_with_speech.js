/** 
    * Approaches a specified object until the robot is within a target distance, opens the gripper, and announces 'Target reached'.
    */
   
async function approach_and_open_gripper_with_speech(object_name, target_distance) {
    try {
        while (true) {
            const distance = await bot.distanceBetweenObjects(object_name, "robot");

            if (distance === null || isNaN(distance)) {
                console.error("Invalid distance reading. Resetting position for safety.");
                await bot.resetPosition();
                return { success: false, reason: "Invalid distance reading." };
            }

            if (distance <= target_distance) {
                console.log("Target distance reached.");
                await bot.speakToHuman("Target reached");
                break;
            }

            // Move forward in small increments to approach the object
            await bot.move(10, 0, 0, 0.25); // Move forward 10 mm
        }

        // Open the gripper
        await bot.openGripper();
        console.log("Gripper opened.");
        return { success: true };
    } catch (error) {
        console.error("Error during approach and open gripper:", error);
        await bot.resetPosition();
        return { success: false, reason: error.message };
    }
}