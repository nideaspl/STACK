/** 
    * Performs horizontal shaking for a specified duration and frequency after a countdown.
    */
   
async function horizontal_shaking_with_countdown(durationSeconds, frequencyHz) {
    try {
        await bot.countDownThreeTwoOne();
        const startTime = Date.now();
        const shakeInterval = 1000 / (frequencyHz * 2);
        const shakeDistance = 20;
        while ((Date.now() - startTime) / 1000 < durationSeconds) {
            await bot.move(0, shakeDistance, 0, 0.25);
            await sleep(shakeInterval);
            await bot.move(0, -shakeDistance, 0, 0.25);
            await sleep(shakeInterval);
        }
        return { success: true };
    } catch (error) {
        await bot.resetPosition();
        return { success: false, reason: error.message };
    }
}