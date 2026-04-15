/**
 * Detect current human hand gesture.
 */
async function detect_gesture() {
    return await bot.handGestureType();
}
