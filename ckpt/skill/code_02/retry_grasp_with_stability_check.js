/** 
    * Attempts to grasp an object, performs a stability test, verifies the grasp, and retries after moving forward if verification fails. Repeats until successful or max retries are reached.
    */
   
async function retry_grasp_with_stability_check(object_name, grasp_threshold = 0.2, max_retries = 5, move_increment = 5) {
    await bot.resetPosition();

    for (let attempt = 1; attempt <= max_retries; attempt++) {
        // Attempt to grasp the object
        await bot.closeGripper();
        await sleep(1000); // Allow time for the gripper to close

        // Perform stability test (shake or move slightly)
        await bot.speakToHuman(`Performing stability test for the ${object_name}.`);
        await bot.move(0, 10, 0); // Move slightly to the right
        await bot.move(0, -10, 0); // Move back to the left

        // Verify the grasp
        const result = await verify_grasp(object_name, grasp_threshold);

        if (result.success) {
            await bot.speakToHuman(`Successfully grasped the ${object_name} on attempt ${attempt}.`);
            return { success: true };
        } else {
            await bot.speakToHuman(`Grasp attempt ${attempt} failed: ${result.reason}. Moving forward and retrying...`);
            await bot.openGripper();
            await sleep(1000); // Allow time for the gripper to open

            // Move forward by the specified increment
            await bot.move(move_increment, 0, 0);
        }
    }

    await bot.speakToHuman(`Failed to grasp the ${object_name} after ${max_retries} attempts.`);
    return { success: false, reason: "max_retries_exceeded" };
}