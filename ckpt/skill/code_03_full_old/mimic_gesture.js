/**
 * Mimic human gesture for N cycles.
 */
async function mimic_gesture(cycles = 50) {
    let count = 0;

    while (count < cycles) {
        const gesture = await detect_gesture();

        if (gesture === "pre-grasp") {
            await set_gripper("open");
        }

        if (gesture === "grasped") {
            await set_gripper("close");
        }

        await sleep(100);
        count++;
    }

    return { success: true };
}
