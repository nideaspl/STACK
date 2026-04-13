/**
 * Skill to perform mimic hand gesture 200 times.
 */
async function mimic_hand_gesture_200_times() {
    await bot.speakToHuman("Get your hand in my view, start to mimic now");
    let attempts = 0;
    while (attempts < 200) {
        const gesture = await bot.handGestureType();
        if (gesture === 'pre-grasp') await bot.openGripper();
        if (gesture === 'grasped') await bot.closeGripper();

        attempts++;
        await sleep(100);
    }
}