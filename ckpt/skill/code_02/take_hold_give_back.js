/** 
    * Receive an object, hold it until the user signals readiness, and give it back when ready.
    */
   
async function take_hold_give_back(object_name) {
    // Step 1: Reset position and prepare to receive the object
    await bot.resetPosition();
    await bot.openGripper();
    await bot.speakToHuman(`Please place the ${object_name} in my gripper.`);
    await sleep(2000);
    await bot.countDownThreeTwoOne();
    await bot.closeGripper();
    await bot.speakToHuman(`${object_name} secured.`);

    // Step 2: Hold the object until the user signals readiness
    await bot.speakToHuman("I am holding the object. Let me know when you are ready to take it back.");
    let readyToRelease = false;
    while (!readyToRelease) {
        const gesture = await bot.handGestureType();

        if (gesture === "pre-grasp") {
            readyToRelease = true;
        }

        await sleep(100); // Avoid busy looping
    }

    // Step 3: Release the object
    await bot.speakToHuman("Pre-grasp gesture detected. Releasing object.");
    await bot.openGripper();
    await bot.speakToHuman(`${object_name} released.`);

    return { success: true };
}