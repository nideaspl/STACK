/** 
    * This skill allows the robot to wave its hand smoothly and gradually when it detects a waving gesture from a human hand. The detection is limited to 200 attempts.
    */
   
async function wave_hand_with_gesture() {
    await bot.resetPosition();
    await bot.speakToHuman("Wave your hand to make me wave mine.");
    
    let attempts = 0;
    const waveSteps = 10; // Number of steps for smooth waving
    const waveDistance = 50; // Total distance for waving (5cm)
    
    while (attempts < 200) {
        const gesture = await bot.handGestureType();
        if (gesture === 'pre-grasp') {
            await bot.speakToHuman("I see you waving!");
            for (let i = 0; i < waveSteps; i++) {
                await bot.moveTo(0, waveDistance / waveSteps, 0); // Move right gradually
                await sleep(50);
            }
            for (let i = 0; i < waveSteps; i++) {
                await bot.moveTo(0, -waveDistance / waveSteps, 0); // Move left gradually
                await sleep(50);
            }
        }
        attempts++;
        await sleep(100); // Check for gesture every 100ms
    }
    
    await bot.speakToHuman("Gesture detection limit reached.");
}