/** 
    * Wait for a hand to appear, open the gripper, countdown 3-2-1, then close the gripper to receive an object. Success is determined by the gripper not being fully closed.
    */
   
async function receive_object(object_name, threshold) {
    await bot.startMonitoringObject(object_name);

    while (true) {
        const isHandDetected = await bot.isHandDetected();
        if (isHandDetected) {
            break;
        }
        await bot.speakToHumanNonBlock("Waiting for your hand to appear.");
        await sleep(1000); // Wait for 1 second before checking again
    }

    await bot.openGripper();
    await bot.countDownThreeTwoOne();
    await bot.closeGripper();

    const gripperStatus = await bot.isGripperFullyClosed();
    if (gripperStatus.data) {
        await bot.speakToHuman("Failed to secure the object. Resetting position.");
        await bot.resetPosition();
        return { success: false, message: "Grasp failed." };
    }

    await bot.speakToHuman("Object received successfully.");
    return { success: true, message: "Object received." };
}