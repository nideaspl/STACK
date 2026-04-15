/** 
    * Waits for an object to be placed securely inside the robot's gripper for a specified timeout duration (default 10 seconds). Performs a countdown and secures the object if detected. Announces timeout if the object is not received.
    */
   
async function wait_for_object_with_timeout(object_name, timeout_duration = 10000) {
    await bot.resetPosition();
    await bot.openGripper();
    await bot.speakToHuman(`Please place the ${object_name} in my gripper.`);

    const startTime = Date.now();
    while (Date.now() - startTime < timeout_duration) {
        const distance = await bot.distanceBetweenObjects(object_name, "robot");
        if (distance !== null && distance < 0.2) { // Assuming detection within 0.2 meters indicates object is inside the gripper
            await bot.speakToHuman(`${object_name} detected. Counting down.`);
            await bot.countDownThreeTwoOne();
            await bot.closeGripper();
            await bot.speakToHuman(`${object_name} secured.`);
            return { success: true };
        }
        await sleep(1000); // Wait for 1 second before checking again
    }

    await bot.speakToHuman(`Timeout: ${object_name} not received within ${timeout_duration / 1000} seconds.`);
    return { success: false, reason: "timeout" };
}