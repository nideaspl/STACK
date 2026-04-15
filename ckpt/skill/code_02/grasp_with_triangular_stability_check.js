/** 
    * Attempts to grasp an object, waits for user placement, performs triangular motion to verify stability, and retries if unstable.
    */
   
async function grasp_with_triangular_stability_check(object_name, max_retries = 3, grasp_threshold = 0.2) {
    await bot.resetPosition();
    await bot.openGripper();
    await bot.speakToHuman(`Please place the ${object_name} in my gripper.`);

    for (let attempt = 1; attempt <= max_retries; attempt++) {
        await bot.speakToHuman(`Attempt ${attempt} to grasp the ${object_name}. Waiting for stability...`);
        await sleep(3000); // Wait for the user to place the object
        await bot.closeGripper();
        await sleep(1000); // Allow time for the gripper to close

        // Perform triangular motion to verify stability
        await bot.speakToHuman(`Performing triangular motion to verify stability of the ${object_name}.`);
        await triangular_motion();

        // Verify the grasp
        const result = await verify_grasp(object_name, grasp_threshold);

        if (result.success) {
            await bot.speakToHuman(`Successfully grasped the ${object_name} on attempt ${attempt}.`);
            return { success: true };
        } else {
            await bot.speakToHuman(`Grasp attempt ${attempt} failed: ${result.reason}. Retrying...`);
            await bot.openGripper();
            await sleep(1000); // Allow time for the gripper to open
        }
    }

    await bot.speakToHuman(`Failed to grasp the ${object_name} after ${max_retries} attempts.`);
    return { success: false, reason: "max_retries_exceeded" };
}