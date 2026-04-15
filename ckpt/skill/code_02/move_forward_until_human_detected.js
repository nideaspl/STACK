/** 
    * Moves the robot forward in small increments but stops if a human is detected within a specified threshold distance.
    */
   
async function move_forward_until_human_detected(threshold = 0.5) {
    await bot.resetPosition();

    while (true) {
        const distance = await bot.distanceBetweenObjects("human", "robot");

        if (distance !== null && distance < threshold) {
            await bot.speakToHuman("Human detected. Stopping movement.");
            break;
        }

        // Move forward slightly (e.g., 2 cm)
        await bot.move(20, 0, 0);
        await sleep(500); // Allow time for perception to update
    }

    return { success: true, message: "Stopped due to human detection." };
}