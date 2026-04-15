/**
 * Reactive LED control based on distance.
 */
async function reactive_light_control(target = "human", threshold = 0.6, duration_ms = 10000) {
    const start = Date.now();

    while (Date.now() - start < duration_ms) {

        const result = await is_within_distance("robot", target, threshold);

        if (result.valid && result.isClose) {
            await set_led("on");
        } else {
            await set_led("off");
        }

        await sleep(500);
    }

    await set_led("off");

    return { success: true };
}
