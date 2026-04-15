/** 
    * Stops the robot during motion if a human hand is detected in the camera's field of view.
    */
   
async function stop_if_hand_detected() {
    // Ensure the robot is in a safe state before starting
    await bot.resetPosition();

    // Continuously monitor for a hand during motion
    while (true) {
        const handDetected = await bot.isHandDetected();

        // If a hand is detected, stop the robot
        if (handDetected) {
            await bot.speakToHuman("Stopping due to hand detection.");
            break;
        }

        // Perform a small motion step (example: move forward 1 cm)
        await bot.move(10, 0, 0);

        // Add a small delay to avoid overwhelming the system
        await sleep(100);
    }
}