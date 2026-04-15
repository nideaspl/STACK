/** 
    * Receive an object from a human and release it when a pre-grasp gesture is detected.
    */
   
async function receive_and_release_on_pregrasp(object_name) {
    // Step 1: Reset position and prepare to receive the object
    await bot.resetPosition();
    await bot.openGripper();
    await bot.speakToHuman(`Please place the ${object_name} in my gripper.`);
    await sleep(2000);
    await bot.countDownThreeTwoOne();
    await bot.closeGripper();
    await bot.speakToHuman(`${object_name} secured.`);

    // Step 2: Monitor for pre-grasp gesture
    let released = false;
    while (!released) {
        const gesture = await bot.handGestureType();

        if (gesture === "pre-grasp") {
            await bot.speakToHuman("Pre-grasp gesture detected. Releasing object.");
            await bot.openGripper();
            released = true;
        }

        await sleep(100); // Avoid busy looping
    }

    return { success: true };
}