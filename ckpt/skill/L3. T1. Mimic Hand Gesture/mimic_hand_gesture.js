/** 
    * Mimics the human hand gesture for a specified duration in milliseconds.
    */
   
async function mimic_hand_gesture(durationMs) {
    const startTime = Date.now();
    while (Date.now() - startTime < durationMs) {
        const gestureTypeResult = await bot.handGestureType();
        if (gestureTypeResult.success) {
            const gestureType = gestureTypeResult.data;
            if (gestureType === 'pre-grasp') {
                await bot.openGripper();
            } else if (gestureType === 'grasped') {
                await bot.closeGripper();
            }
        }
        await sleep(100); // Check gesture every 100ms
    }
    await bot.resetPosition();
}