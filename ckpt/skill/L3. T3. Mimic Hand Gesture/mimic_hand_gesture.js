/** 
    * Mimics a human hand gesture for a specified duration by detecting the gesture type and responding with gripper actions. Fixes gesture result interpretation.
    */
   
async function mimic_hand_gesture(durationMs) {
    const startTime = Date.now();
    while (Date.now() - startTime < durationMs) {
        const gestureResult = await bot.handGestureType();
        if (gestureResult.success) {
            const gestureType = gestureResult.data;
            console.log(`Detected gesture: ${gestureType}`);
            if (gestureType === 'pre-grasp') {
                console.log('Opening gripper...');
                await bot.openGripper();
            } else if (gestureType === 'grasped') {
                console.log('Closing gripper...');
                await bot.closeGripper();
            } else {
                console.log('No valid gesture detected, skipping action.');
            }
        } else {
            console.log('Failed to detect gesture, skipping action.');
        }
        await sleep(500); // Pause briefly to avoid excessive polling
    }
    console.log('Task complete, resetting position.');
    await bot.resetPosition(); // Reset position after mimicking
}