/**
 * Perform horizontal triangular motion.
 */
async function triangular_motion() {
    await move_relative(50, 0, 0);
    await sleep(1000);

    await move_relative(-25, 43.3, 0);
    await sleep(1000);

    await move_relative(-25, -43.3, 0);
    await sleep(1000);
}
