async function isHandDetected() {
    // Returns true if a human hand is detected in the workspace
    return await bot.getPerception('isHandDetected');
}