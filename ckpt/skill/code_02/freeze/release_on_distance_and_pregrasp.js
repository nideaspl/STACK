/** 
    * Release an object only if the human is within 0.9 meters and a pre-grasp gesture is detected.
    */
   
async function release_on_distance_and_pregrasp(object_name, distance_threshold = 0.9) {
    // Step 1: Reset position and prepare to receive the object
    await bot.resetPosition();
    await bot.openGripper();
    await bot.speakToHuman(`Please place the ${object_name} in my gripper.`);
    await sleep(2000);
    await bot.countDownThreeTwoOne();
    await bot.closeGripper();
    await bot.speakToHuman(`${object_name} secured.`);

    // Step 2: Monitor for pre-grasp gesture and distance
    let released = false;
    while (!released) {
        const gesture = await bot.handGestureType();
        const distance = await bot.distanceBetweenObjects("human", "robot");

        if (gesture === "pre-grasp" && distance <= distance_threshold) {
            await bot.speakToHuman("Pre-grasp gesture detected and human is within range. Releasing object.");
            await bot.openGripper();
            released = true;
        }

        await sleep(100); // Avoid busy looping
    }

    return { success: true };
}