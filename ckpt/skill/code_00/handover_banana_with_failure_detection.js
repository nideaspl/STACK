/** 
    * Receives a banana from a human and checks if it is secured by measuring the distance. If the distance is less than 0.1 meters, it confirms the banana is secured; otherwise, it prompts to try again.
    */
   
async function handover_banana_with_failure_detection() {
    await bot.resetPosition();
    await bot.openGripper();
    await bot.startMonitoringObjects('robot', 'banana');
    await bot.speakToHuman("Please place the banana in my gripper.");
    await sleep(2000);
    await bot.countDownThreeTwoOne();
    await bot.closeGripper();
    const distance = await bot.distanceBetweenObjects('robot', 'banana');
    await sleep(2000);
    if (distance === -1) {
	    await bot.speakToHuman("Object not detected.");
	}
	else if (distance < 0.2) { // Assuming 0.2 meters as the threshold for a successful grasp
        await bot.speakToHuman("Banana secured");
    } else {
        await bot.speakToHuman("Failed to secure the banana. Please try again.");
    }
}