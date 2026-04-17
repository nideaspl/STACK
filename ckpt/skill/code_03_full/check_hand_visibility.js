/** 
    * Checks if a human hand is visible in the robot's camera field of view and communicates the result via speech.
    */
   
async function check_hand_visibility() {
    const isHandVisible = await bot.isHandDetected();
    await bot.speakToHuman(`Hand visibility: ${isHandVisible}`);
    return { success: true, handVisible: isHandVisible };
}