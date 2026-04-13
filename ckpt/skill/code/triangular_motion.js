/**
 * Skill to do a triangular motion horizontally.
 */
async function triangular_motion() {
    // Move to the first point of the triangle
    await bot.move(50, 0, 0); // Move forward
    await sleep(1000);

    // Move to the second point of the triangle
    await bot.move(-25, 43.3, 0); // Move left and backward
    await sleep(1000);

    // Move back to the starting point
    await bot.move(-25, -43.3, 0); // Move right and backward
    await sleep(1000);
}