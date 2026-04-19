/** 
    * Mimic a detected hand gesture for a specified duration by opening and closing the gripper.
    */
   
async function mimic_hand_gesture(duration) {
    const startTime = Date.now();
    while (Date.now() - startTime < duration * 1000) {
        const gestureType = await bot.handGestureType();
        if (gestureType === 'pre-grasp') {
            await bot.openGripper();
        } else if (gestureType === 'grasped') {
            await bot.closeGripper();
        }
        await sleep(500); // Check every 500ms
    }
    await bot.resetPosition();
}