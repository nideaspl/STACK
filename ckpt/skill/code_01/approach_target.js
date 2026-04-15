/**
 * Approach target incrementally.
 */
async function approach_target(target, threshold = 0.20, step_large = 20, step_small = 5, max_attempts = 10) {
    let attempts = 0;

    while (attempts < max_attempts) {
        const { success, distance } = await check_proximity(target, threshold);

        if (success) {
            return { success: true };
        }

        const step = distance > 0.3 ? step_large : step_small;
        await move_relative(step, 0, 0);
        await sleep(500);

        attempts++;
    }

    return { success: false };
}
