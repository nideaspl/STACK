/** 
    * Performs a multimodal dance with movement, LED interaction, vocal sound, and rhythm.
    */
   
async function multimodal_dance() {
    try {
        // Step 1: Perform circular motion vertically
        const circularResult = await circular_motion_vertical(30, 0.5, 36);
        if (!circularResult.success) {
            throw new Error("Circular motion failed: " + circularResult.reason);
        }

        // Step 2: Perform horizontal shaking with rhythm
        const shakingResult = await horizontal_shaking_with_countdown(5, 2);
        if (!shakingResult.success) {
            throw new Error("Horizontal shaking failed: " + shakingResult.reason);
        }

        // Step 3: LED interaction
        await blink_led(3, 5); // Blink LED at 3 Hz for 5 seconds

        // Step 4: Vocal sound
        await bot.speak("Enjoy the dance!");

        return { success: true };
    } catch (error) {
        await bot.resetPosition();
        return { success: false, reason: error.message };
    }
}