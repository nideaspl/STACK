/**
 * Receive and object from human with count down.
 */
async function receive_object_from_human() {
    await bot.resetPosition();
    await bot.openGripper();
    await bot.speakToHuman("Please place the object in my gripper.");
    await sleep(2000);
    await bot.countDownThreeTwoOne();
    await bot.closeGripper();
    await bot.speakToHuman("Object secured");
}